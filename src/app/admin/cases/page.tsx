import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CaseRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge } from "@/components/cases/case-badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatCaseTypeLabel } from "@/lib/cases";

function daysSince(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (24 * 3600 * 1000)));
}

export default async function AdminCasesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("cases")
    .select("*, organizations(name)")
    .order("created_at", { ascending: false });

  if (status && status !== "all") query = query.eq("status", status);
  if (q) query = query.or(`case_number.ilike.%${q}%`);

  const { data } = await query.limit(250);
  const rows = (data ?? []) as (CaseRow & {
    organizations?: { name: string } | null;
  })[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Cases
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Use filters and search to triage submitted cases and deadlines.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <CardTitle className="text-base">Case table</CardTitle>
          <form className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
            <Select name="status" defaultValue={status ?? "all"}>
              <SelectTrigger className="w-full md:w-[220px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="removed">Removed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="counter_notice">Counter-notice</SelectItem>
                <SelectItem value="appealed">Appealed</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search case #"
              className="w-full md:w-[260px]"
            />
            <Button type="submit" variant="secondary">
              Apply
            </Button>
          </form>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No cases found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Org</TableHead>
                  <TableHead>Case type</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Case #</TableHead>
                  <TableHead>SLA age</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>{r.organizations?.name ?? "-"}</TableCell>
                    <TableCell>{formatCaseTypeLabel(r.case_type)}</TableCell>
                    <TableCell>
                      <div>{r.platform_name_snapshot}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.platform_category_snapshot}
                      </div>
                    </TableCell>
                    <TableCell>
                      <CaseStatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="font-medium">
                      {r.case_number ?? "-"}
                    </TableCell>
                    <TableCell>{daysSince(r.created_at)}d</TableCell>
                    <TableCell>
                      {r.status === "counter_notice" && r.deadline_date ? (
                        <Badge variant="secondary">{r.deadline_date}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/admin/cases/${r.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

