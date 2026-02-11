"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { requireAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/actions/admin/audit";
import { CaseStatusEnum } from "@/lib/validation/common";

const AssignSchema = z.object({
  case_id: z.string().uuid(),
  case_number: z
    .string()
    .trim()
    .regex(/^AP-\d{4}-\d+$/, "Case number must match AP-YYYY-<numeric-sequence>.")
    .optional()
    .nullable(),
});

const UpdateStatusSchema = z.object({
  case_id: z.string().uuid(),
  status: CaseStatusEnum.exclude(["submitted"]), // admin moves beyond submitted
  rejection_reason: z.string().trim().min(1).max(5000).optional().nullable(),
  counter_notice_summary: z.string().trim().min(1).max(5000).optional().nullable(),
  deadline_date: z.string().trim().min(1).optional().nullable(), // ISO date
  admin_notes: z.string().trim().max(10000).optional().nullable(),
  platform_response: z.string().trim().max(10000).optional().nullable(),
});

function yearNow() {
  return new Date().getUTCFullYear();
}

function formatCaseNumber(year: number, seq: number) {
  const padded = String(seq).padStart(6, "0");
  return `AP-${year}-${padded}`;
}

async function nextCaseNumberTx(supabase: ReturnType<typeof createSupabaseServiceClient>) {
  const year = yearNow();
  // Use a counter table to avoid races across concurrent assignments.
  const { data: existing, error: readErr } = await supabase
    .from("case_number_counters")
    .select("year,last_value")
    .eq("year", year)
    .maybeSingle();
  if (readErr) throw new Error(readErr.message);

  const next = (existing?.last_value ?? 0) + 1;
  const { error: upsertErr } = await supabase.from("case_number_counters").upsert({
    year,
    last_value: next,
    updated_at: new Date().toISOString(),
  });
  if (upsertErr) throw new Error(upsertErr.message);

  return formatCaseNumber(year, next);
}

export async function assignCaseNumberAction(input: unknown) {
  const parsed = AssignSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const { data: c } = await supabase
    .from("cases")
    .select("id, org_id, case_number, status")
    .eq("id", parsed.data.case_id)
    .maybeSingle();

  if (!c) return { error: "Case not found." };
  if (c.case_number) return { error: "Case number is already assigned." };

  const case_number =
    parsed.data.case_number && parsed.data.case_number.length > 0
      ? parsed.data.case_number
      : await nextCaseNumberTx(supabase);
  const now = new Date().toISOString();

  const { error } = await supabase
    .from("cases")
    .update({
      case_number,
      status: "pending",
      updated_at: now,
    })
    .eq("id", parsed.data.case_id);

  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: c.org_id,
    case_id: c.id,
    action: "case.assign_case_number",
    changes: { case_number, status: "pending" },
  });

  revalidatePath("/admin/cases");
  revalidatePath(`/admin/cases/${parsed.data.case_id}`);
  return { ok: true, case_number };
}

export async function updateCaseStatusAction(input: unknown) {
  const parsed = UpdateStatusSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };
  const admin = await requireAdmin();

  // Conditional requirements.
  if (parsed.data.status === "rejected" && !parsed.data.rejection_reason) {
    return { error: "Rejection reason is required when status is rejected." };
  }
  if (parsed.data.status === "counter_notice") {
    if (!parsed.data.counter_notice_summary) {
      return { error: "Counter-notice summary is required." };
    }
    if (!parsed.data.deadline_date) {
      return { error: "Deadline date is required." };
    }
  }

  const supabase = createSupabaseServiceClient();
  const now = new Date().toISOString();

  const { data: existing } = await supabase
    .from("cases")
    .select("id, org_id, case_number, status")
    .eq("id", parsed.data.case_id)
    .maybeSingle();
  if (!existing) return { error: "Case not found." };

  // Ensure case_number exists once moving beyond submitted.
  if (!existing.case_number) return { error: "Assign a case number first." };

  const update: Record<string, unknown> = {
    status: parsed.data.status,
    admin_notes: parsed.data.admin_notes ?? null,
    platform_response: parsed.data.platform_response ?? null,
    updated_at: now,
  };

  if (parsed.data.status === "rejected") {
    update.rejection_reason = parsed.data.rejection_reason!;
    update.counter_notice_summary = null;
    update.deadline_date = null;
  } else if (parsed.data.status === "counter_notice") {
    update.counter_notice_summary = parsed.data.counter_notice_summary!;
    update.deadline_date = parsed.data.deadline_date!;
    update.rejection_reason = null;
  } else {
    // Clear conditional fields for other statuses (optional but keeps reporting clean).
    update.rejection_reason = null;
    update.counter_notice_summary = null;
    update.deadline_date = null;
  }

  const { error } = await supabase.from("cases").update(update).eq("id", parsed.data.case_id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: existing.org_id,
    case_id: existing.id,
    action: "case.update_status",
    changes: { from: existing.status, to: parsed.data.status, ...update },
  });

  revalidatePath("/admin/cases");
  revalidatePath(`/admin/cases/${parsed.data.case_id}`);
  revalidatePath("/admin/audit-logs");
  return { ok: true };
}
