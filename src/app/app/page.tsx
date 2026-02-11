import Link from "next/link";
import { subDays, addDays, formatISO } from "date-fns";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

async function countCases(params: {
  orgId: string;
  status?: string;
  from?: string;
  to?: string;
}) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("org_id", params.orgId);
  if (params.status) q = q.eq("status", params.status);
  if (params.from) q = q.gte("created_at", params.from);
  if (params.to) q = q.lte("created_at", params.to);
  const { count } = await q;
  return count ?? 0;
}

export default async function AppDashboardPage() {
  const profile = await requireProfile();
  if (!profile.org_id) {
    return (
      <div className="space-y-4">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>
        <Card>
          <CardHeader>
            <CardTitle>Organization not set</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your user is not assigned to an organization yet. Ask an admin to
            set your `profiles.org_id`.
          </CardContent>
        </Card>
      </div>
    );
  }

  const from7 = formatISO(subDays(new Date(), 7));
  const submitted7 = await countCases({ orgId: profile.org_id, status: "submitted", from: from7 });
  const removed7 = await countCases({ orgId: profile.org_id, status: "removed", from: from7 });
  const rejected7 = await countCases({ orgId: profile.org_id, status: "rejected", from: from7 });

  const supabase = await createSupabaseServerClient();
  const { count: worksCount } = await supabase
    .from("works")
    .select("id", { count: "exact", head: true })
    .eq("org_id", profile.org_id);

  const today = new Date();
  const deadlineFrom = formatISO(today, { representation: "date" });
  const deadlineTo = formatISO(addDays(today, 14), { representation: "date" });
  const { count: deadlineCount } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("org_id", profile.org_id)
    .eq("status", "counter_notice")
    .gte("deadline_date", deadlineFrom)
    .lte("deadline_date", deadlineTo);

  const activeCount =
    (await countCases({ orgId: profile.org_id, status: "submitted" })) +
    (await countCases({ orgId: profile.org_id, status: "pending" })) +
    (await countCases({ orgId: profile.org_id, status: "counter_notice" })) +
    (await countCases({ orgId: profile.org_id, status: "appealed" }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>
        <Button asChild>
          <Link href="/app/cases/new">Create a new case</Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>No active takedown requests</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              {activeCount === 0
                ? "You have no active cases requiring attention."
                : `Active cases: ${activeCount}`}
            </div>
            <Button asChild variant="secondary">
              <Link href="/app/cases/new">Create a new case</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reference library coverage</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              Works in library: {worksCount ?? 0}
            </div>
            <Button asChild variant="secondary">
              <Link href="/app/library">Add a work</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Case activity (last 7 days)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-muted-foreground">Submitted</div>
              <div className="mt-1 text-2xl font-semibold">{submitted7}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Removed</div>
              <div className="mt-1 text-2xl font-semibold">{removed7}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Not removed</div>
              <div className="mt-1 text-2xl font-semibold">{rejected7}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              Upcoming counter-notice deadlines (next 14 days): {deadlineCount ?? 0}
            </div>
            <Button asChild variant="secondary">
              <Link href="/app/cases?status=counter_notice">View cases</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
