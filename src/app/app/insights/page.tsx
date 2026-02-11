import { subDays, formatISO } from "date-fns";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function InsightsPage() {
  const profile = await requireProfile();
  if (!profile.org_id) {
    return (
      <div className="rounded-2xl border bg-background p-6 text-sm text-muted-foreground">
        Your user is not assigned to an organization. Ask an admin to set your `profiles.org_id`.
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const from30 = formatISO(subDays(new Date(), 30));

  const { count: created30 } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("org_id", profile.org_id)
    .gte("created_at", from30);

  const { count: removed30 } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("org_id", profile.org_id)
    .eq("status", "removed")
    .gte("created_at", from30);

  const { count: rejected30 } = await supabase
    .from("cases")
    .select("id", { count: "exact", head: true })
    .eq("org_id", profile.org_id)
    .eq("status", "rejected")
    .gte("created_at", from30);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Insights
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Basic operational metrics for the last 30 days.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cases created</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{created30 ?? 0}</div>
            <div className="text-xs text-muted-foreground">Last 30 days</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Removed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{removed30 ?? 0}</div>
            <div className="text-xs text-muted-foreground">Last 30 days</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Not removed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{rejected30 ?? 0}</div>
            <div className="text-xs text-muted-foreground">Last 30 days</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
