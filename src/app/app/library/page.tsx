import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { WorkChangeRequestRow, WorkRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateWorkDialog } from "@/components/library/create-work-dialog";
import { RequestWorkDeleteButton } from "@/components/library/request-work-delete-button";
import { formatWorkTypeLabel } from "@/lib/works";

export default async function LibraryPage() {
  const profile = await requireProfile();
  if (!profile.org_id) {
    return (
      <div className="rounded-2xl border bg-background p-6 text-sm text-muted-foreground">
        Your user is not assigned to an organization. Ask an admin to set your
        `profiles.org_id`.
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("works")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as WorkRow[];

  const { data: requestData } = await supabase
    .from("work_change_requests")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false })
    .limit(200);
  const requests = (requestData ?? []) as WorkChangeRequestRow[];
  const pendingDeleteIds = new Set(
    requests
      .filter((r) => r.request_type === "delete" && r.status === "pending" && r.work_id)
      .map((r) => r.work_id as string),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Reference Library
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add or remove works through admin-approved requests.
          </p>
        </div>
        <CreateWorkDialog orgId={profile.org_id} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Approved works</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No approved works yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Release</TableHead>
                  <TableHead>Docs</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.title}</TableCell>
                    <TableCell>{formatWorkTypeLabel(w.work_type)}</TableCell>
                    <TableCell className="text-muted-foreground">{w.author ?? "-"}</TableCell>
                    <TableCell className="text-muted-foreground">{w.release_date ?? "-"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {w.attachments?.length ?? 0}
                    </TableCell>
                    <TableCell className="text-right">
                      <RequestWorkDeleteButton
                        workId={w.id}
                        title={w.title}
                        disabled={pendingDeleteIds.has(w.id)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request history</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No requests yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {r.request_type === "add" ? "Add work" : "Delete work"}
                    </TableCell>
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
                      {r.admin_note ? ` | admin note: ${r.admin_note}` : ""}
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
