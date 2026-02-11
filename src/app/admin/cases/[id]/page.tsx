import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CaseRow, NoticeTemplateRow, WorkRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseStatusBadge } from "@/components/cases/case-badge";
import { AdminCaseActions } from "@/components/admin/admin-case-actions";
import { formatWorkTypeLabel } from "@/lib/works";
import { formatCaseTypeLabel } from "@/lib/cases";

export default async function AdminCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("cases")
    .select("*, organizations(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const c = data as CaseRow & { organizations?: { name: string } | null };

  const { data: works } = c.work_ids.length
    ? await supabase.from("works").select("*").in("id", c.work_ids)
    : { data: [] as WorkRow[] };

  const { data: templates } = await supabase
    .from("notice_templates")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Case {c.case_number ?? "Unassigned"}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <CaseStatusBadge status={c.status} />
          <span>{c.organizations?.name ?? "-"}</span>
          <span>-</span>
          <span>{formatCaseTypeLabel(c.case_type)}</span>
          <span>-</span>
          <span>{c.platform_name_snapshot}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Customer submission (read-only)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Work(s) referenced</div>
              <div className="mt-1">
                {(works as WorkRow[]).length ? (
                  <ul className="list-disc pl-5">
                    {(works as WorkRow[]).map((w) => (
                      <li key={w.id}>
                        {w.title}{" "}
                        <span className="text-muted-foreground">
                          ({formatWorkTypeLabel(w.work_type)})
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-muted-foreground">None selected.</div>
                )}
              </div>
            </div>

            <div>
              <div className="text-xs text-muted-foreground">Reported URLs</div>
              <div className="mt-2 space-y-1">
                {c.reported_urls.map((u) => (
                  <a
                    key={u}
                    href={u}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-primary underline-offset-2 hover:underline"
                  >
                    {u}
                  </a>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-muted-foreground">
                Alleged infringement summary
              </div>
              <div className="mt-1 whitespace-pre-wrap rounded-xl border bg-muted/20 p-3">
                {c.description ?? ""}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Claimant</div>
                <div className="mt-1 font-medium">{c.claimant_name}</div>
                <div className="text-muted-foreground">{c.claimant_email}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  Company / jurisdiction
                </div>
                <div className="mt-1 text-muted-foreground">
                  {c.claimant_company ?? "-"} - {c.jurisdiction ?? "-"}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs text-muted-foreground">
                Attachments / proofs
              </div>
              <div className="mt-2 space-y-2">
                {(c.attachments ?? []).length ? (
                  (c.attachments ?? []).map((a) => (
                    <div
                      key={a.path}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2"
                    >
                      <div className="min-w-0 truncate">{a.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {Math.round(a.size / 1024)} KB
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                    No attachments.
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <AdminCaseActions
          c={c as CaseRow}
          templates={(templates ?? []) as NoticeTemplateRow[]}
        />
      </div>
    </div>
  );
}


