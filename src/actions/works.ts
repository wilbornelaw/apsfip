"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CreateWorkSchema } from "@/lib/validation/works";
import { writeAuditLog } from "@/actions/admin/audit";

export async function createWorkAction(input: unknown) {
  const parsed = CreateWorkSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const profile = await requireProfile();
  if (!profile.org_id) return { error: "Your account is not assigned to an organization." };

  const supabase = await createSupabaseServerClient();
  const now = new Date().toISOString();

  const payload = {
    title: parsed.data.title,
    work_type: parsed.data.work_type,
    author: parsed.data.author ?? null,
    release_date: parsed.data.release_date || null,
    ownership_basis: parsed.data.ownership_basis ?? null,
    reference_urls: parsed.data.reference_urls,
    attachments: parsed.data.attachments,
    notes: parsed.data.notes ?? null,
  };

  const { error } = await supabase.from("work_change_requests").insert({
    org_id: profile.org_id,
    request_type: "add",
    status: "pending",
    requested_by: profile.id,
    payload,
    created_at: now,
    updated_at: now,
  });

  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: profile.id,
    actor_role: profile.role,
    org_id: profile.org_id,
    case_id: null,
    action: "work.request_add",
    changes: payload,
  });

  revalidatePath("/app/library");
  revalidatePath("/admin/library-approvals");
  revalidatePath("/app");
  return { ok: true };
}

export async function requestWorkDeletionAction(input: { work_id: string }) {
  const profile = await requireProfile();
  if (!profile.org_id) return { error: "Your account is not assigned to an organization." };
  if (!input?.work_id) return { error: "work_id is required." };

  const supabase = await createSupabaseServerClient();

  const { data: work, error: workErr } = await supabase
    .from("works")
    .select("id, org_id, title")
    .eq("id", input.work_id)
    .eq("org_id", profile.org_id)
    .maybeSingle();
  if (workErr) return { error: workErr.message };
  if (!work) return { error: "Work not found in your organization." };

  const { data: existingPending } = await supabase
    .from("work_change_requests")
    .select("id")
    .eq("org_id", profile.org_id)
    .eq("request_type", "delete")
    .eq("status", "pending")
    .eq("work_id", work.id)
    .maybeSingle();
  if (existingPending) return { error: "A pending deletion request already exists for this work." };

  const now = new Date().toISOString();
  const { error } = await supabase.from("work_change_requests").insert({
    org_id: profile.org_id,
    request_type: "delete",
    status: "pending",
    requested_by: profile.id,
    work_id: work.id,
    payload: {
      title: work.title,
    },
    created_at: now,
    updated_at: now,
  });
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: profile.id,
    actor_role: profile.role,
    org_id: profile.org_id,
    case_id: null,
    action: "work.request_delete",
    changes: { work_id: work.id, title: work.title },
  });

  revalidatePath("/app/library");
  revalidatePath("/admin/library-approvals");
  return { ok: true };
}
