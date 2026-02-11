import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CaseRow, WorkRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CaseStatusBadge } from "@/components/cases/case-badge";
import { formatCaseNumber } from "@/lib/format";
import { CaseEvidenceManager } from "@/components/cases/evidence-manager";
import { formatWorkTypeLabel } from "@/lib/works";
import { formatCaseTypeLabel } from "@/lib/cases";

export default async function CustomerCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireProfile();
  if (!profile.org_id) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: row } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (!row) notFound();

  const c = row as CaseRow;

  const { data: works } = c.work_ids.length
    ? await supabase.from("works").select("*").in("id", c.work_ids)
    : { data: [] as WorkRow[] };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Case {formatCaseNumber(c.case_number)}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <CaseStatusBadge status={c.status} />
            <div className="text-sm text-muted-foreground">
              {c.platform_name_snapshot} - {formatCaseTypeLabel(c.case_type)}
            </div>
          </div>
        </div>
        <Button asChild variant="secondary">
          <Link href="/app/cases">Back to cases</Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submission</CardTitle>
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
                <div className="text-xs text-muted-foreground">Company / jurisdiction</div>
                <div className="mt-1 text-muted-foreground">
                  {c.claimant_company ?? "-"} - {c.jurisdiction ?? "-"}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <CaseEvidenceManager
            orgId={profile.org_id}
            caseId={c.id}
            status={c.status}
            initial={c.attachments ?? []}
          />
        </div>
      </div>
    </div>
  );
}


