import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuditLogRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function AdminAuditLogsPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(250);

  const rows = (data ?? []) as AuditLogRow[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Audit logs
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Immutable operational log stream for admin actions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Latest</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Org</TableHead>
                <TableHead>Case</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(r.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.actor_id ?? "-"} ({r.actor_role ?? "-"})
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.org_id ?? "-"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.case_id ?? "-"}
                  </TableCell>
                  <TableCell className="font-medium">{r.action}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

