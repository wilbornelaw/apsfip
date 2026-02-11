import Link from "next/link";
import { subDays, addDays, formatISO } from "date-fns";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const from7 = formatISO(subDays(new Date(), 7));
  const today = new Date();
  const deadlineFrom = formatISO(today, { representation: "date" });
  const deadlineTo = formatISO(addDays(today, 30), { representation: "date" });

  const { count: unassigned } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .is("case_number", null)
    .eq("status", "submitted");

  const { count: pending } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  const { count: removed7 } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("status", "removed")
    .gte("updated_at", from7);

  const { count: rejected7 } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("status", "rejected")
    .gte("updated_at", from7);

  const { count: counterOpen } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("status", "counter_notice")
    .gte("deadline_date", deadlineFrom)
    .lte("deadline_date", deadlineTo);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Admin dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Operational KPIs for case intake and outcomes.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/cases">Open cases table</Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Unassigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{unassigned ?? 0}</div>
            <div className="text-xs text-muted-foreground">
              Submitted with no case #
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{pending ?? 0}</div>
            <div className="text-xs text-muted-foreground">
              In review / in progress
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Removed (7d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{removed7 ?? 0}</div>
            <div className="text-xs text-muted-foreground">
              Updated in last 7 days
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Rejected (7d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{rejected7 ?? 0}</div>
            <div className="text-xs text-muted-foreground">
              Updated in last 7 days
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Counter-notice</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{counterOpen ?? 0}</div>
            <div className="text-xs text-muted-foreground">
              Open deadlines (30d)
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
