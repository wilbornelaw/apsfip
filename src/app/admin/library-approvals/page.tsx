import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { WorkChangeRequestRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WorkRequestActions } from "@/components/admin/library/work-request-actions";
import { Button } from "@/components/ui/button";

type WorkRequestRow = WorkChangeRequestRow & {
  organizations?: { name: string } | null;
};

type Filters = {
  status?: string;
  org?: string;
  type?: string;
};

const STATUS_OPTIONS = ["all", "pending", "approved", "rejected"] as const;
const TYPE_OPTIONS = ["all", "add", "delete"] as const;

export default async function AdminLibraryApprovalsPage(props: {
  searchParams?: Promise<Filters>;
}) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const searchParams = (await props.searchParams) ?? {};

  const status = STATUS_OPTIONS.includes(searchParams.status as (typeof STATUS_OPTIONS)[number])
    ? (searchParams.status as (typeof STATUS_OPTIONS)[number])
    : "all";
  const requestType = TYPE_OPTIONS.includes(searchParams.type as (typeof TYPE_OPTIONS)[number])
    ? (searchParams.type as (typeof TYPE_OPTIONS)[number])
    : "all";
  const orgId = searchParams.org?.trim() || "all";

  const { data: orgData } = await supabase
    .from("organizations")
    .select("id, name")
    .order("name", { ascending: true })
    .limit(500);

  const organizations = (orgData ?? []) as { id: string; name: string }[];

  let query = supabase
    .from("work_change_requests")
    .select("*, organizations(name)")
    .order("created_at", { ascending: false })
    .limit(300);

  if (status !== "all") query = query.eq("status", status);
  if (requestType !== "all") query = query.eq("request_type", requestType);
  if (orgId !== "all") query = query.eq("org_id", orgId);

  const { data } = await query;

  const rows = ((data ?? []) as WorkRequestRow[]).map((r) => ({
    ...r,
    organizations: Array.isArray(r.organizations) ? r.organizations[0] : r.organizations,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Reference Library Approvals
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review customer requests to add or delete works.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_2fr_auto_auto]" method="get">
            <select
              name="status"
              defaultValue={status}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              name="type"
              defaultValue={requestType}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All request types</option>
              <option value="add">Add work</option>
              <option value="delete">Delete work</option>
            </select>

            <select
              name="org"
              defaultValue={orgId}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All organizations</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>

            <Button type="submit">Apply</Button>
            <Button asChild type="button" variant="secondary">
              <Link href="/admin/library-approvals">Reset</Link>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No requests found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>{r.organizations?.name ?? r.org_id}</TableCell>
                    <TableCell>{r.request_type === "add" ? "Add work" : "Delete work"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.status === "approved"
                            ? "default"
                            : r.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.request_type === "add"
                        ? `${r.payload?.title ?? "Requested work"} | docs: ${r.payload?.attachments?.length ?? 0}`
                        : `work_id: ${r.work_id ?? "-"}`}
                      {r.admin_note ? ` | note: ${r.admin_note}` : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <WorkRequestActions requestId={r.id} status={r.status} />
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
