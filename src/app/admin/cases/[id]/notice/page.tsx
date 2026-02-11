import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildNoticeVariables, renderTemplateText } from "@/lib/notice";
import type { CaseRow, NoticeTemplateRow } from "@/lib/db/types";
import { Button } from "@/components/ui/button";
import { formatCaseTypeLabel } from "@/lib/cases";

export default async function AdminCaseNoticePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireAdmin();

  const templateId = typeof sp.template === "string" ? sp.template : undefined;

  const supabase = await createSupabaseServerClient();
  const { data: c0 } = await supabase
    .from("cases")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!c0) notFound();
  const c = c0 as CaseRow;

  const { data: templates } = await supabase
    .from("notice_templates")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false });

  const typedTemplates = (templates ?? []) as NoticeTemplateRow[];
  const selected =
    (templateId ? typedTemplates.find((t) => t.id === templateId) : null) ??
    typedTemplates[0] ??
    null;
  if (!selected) {
    return (
      <div className="p-6 text-sm">
        No active templates available. Create one in Admin / Templates.
      </div>
    );
  }

  const t = selected as NoticeTemplateRow;
  const vars = buildNoticeVariables({
    case_number: c.case_number,
    status: c.status,
    case_type: formatCaseTypeLabel(c.case_type),
    platform_name_snapshot: c.platform_name_snapshot,
    platform_category_snapshot: c.platform_category_snapshot,
    description: c.description,
    reported_urls: c.reported_urls,
    claimant_name: c.claimant_name,
    claimant_email: c.claimant_email,
    claimant_company: c.claimant_company,
    jurisdiction: c.jurisdiction,
  });

  const subject = t.subject ? renderTemplateText(t.subject, vars) : "";
  const body = renderTemplateText(t.body, vars);

  return (
    <div className="min-h-screen bg-muted/30 p-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-4 print:max-w-none print:space-y-0">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <div>
            <div className="text-sm font-semibold">Printable notice</div>
            <div className="text-xs text-muted-foreground">
              Template: {t.name} ({t.channel})
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="secondary">
              <Link href={`/admin/cases/${c.id}`}>Back</Link>
            </Button>
            <Button onClick={() => window.print()}>Print</Button>
          </div>
        </div>

        <div className="rounded-2xl border bg-background p-8 shadow-sm print:rounded-none print:border-0 print:p-10 print:shadow-none">
          <div className="text-xs text-muted-foreground">Subject</div>
          <div className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold">
            {subject || "(no subject)"}
          </div>

          <div className="mt-6 whitespace-pre-wrap text-sm leading-6">
            {body}
          </div>

          <div className="mt-10 border-t pt-4 text-xs text-muted-foreground">
            Generated from template &quot;{t.name}&quot; for case{" "}
            {c.case_number ?? "Unassigned"}.
          </div>
        </div>
      </div>
    </div>
  );
}

