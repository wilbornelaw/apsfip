"use server";

import { revalidatePath } from "next/cache";
import { CreateCaseSchema, UpdateCaseAttachmentsSchema } from "@/lib/validation/cases";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import type { CaseAttachment } from "@/lib/db/types";

export async function createCaseAction(input: unknown) {
  const parsed = CreateCaseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const profile = await requireProfile();
  if (!profile.org_id) return { error: "Your account is not assigned to an organization." };

  const supabase = await createSupabaseServerClient();

  // Platform snapshot (customers can only choose from active catalog).
  const { data: platform, error: platformError } = await supabase
    .from("platforms")
    .select("id, name, category, icon_key, is_active")
    .eq("id", parsed.data.platform_id)
    .maybeSingle();

  if (platformError || !platform || !platform.is_active) {
    return { error: "Selected platform is not available." };
  }

  // Validate works belong to org (best-effort; final enforcement is RLS + server-side filtering).
  if (parsed.data.work_ids.length) {
    const { data: works } = await supabase
      .from("works")
      .select("id")
      .in("id", parsed.data.work_ids);
    const ok = new Set((works ?? []).map((w) => w.id));
    if (ok.size !== parsed.data.work_ids.length) {
      return { error: "One or more selected works are not available." };
    }
  }

  const now = new Date().toISOString();
  const { data: inserted, error } = await supabase
    .from("cases")
    .insert({
      org_id: profile.org_id,
      created_by: profile.id,
      case_number: null,
      status: "submitted",
      case_type: parsed.data.case_type,
      platform_id: platform.id,
      platform_name_snapshot: platform.name,
      platform_category_snapshot: platform.category,
      platform_icon_key_snapshot: platform.icon_key,
      work_ids: parsed.data.work_ids,
      reported_urls: parsed.data.reported_urls,
      description: parsed.data.description,
      claimant_name: parsed.data.claimant_name,
      claimant_email: parsed.data.claimant_email,
      claimant_company: parsed.data.claimant_company ?? null,
      jurisdiction: parsed.data.jurisdiction ?? null,
      attachments: [] as CaseAttachment[],
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .maybeSingle();

  if (error || !inserted) return { error: error?.message ?? "Failed to create case." };

  revalidatePath("/app/cases");
  revalidatePath("/app");
  return { case_id: inserted.id as string };
}

export async function updateCaseAttachmentsAction(input: unknown) {
  const parsed = UpdateCaseAttachmentsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const profile = await requireProfile();
  if (!profile.org_id) return { error: "Your account is not assigned to an organization." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("cases")
    .update({ attachments: parsed.data.attachments, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.case_id);

  if (error) return { error: error.message };
  revalidatePath(`/app/cases/${parsed.data.case_id}`);
  return { ok: true };
}
