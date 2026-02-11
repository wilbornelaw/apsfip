"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { writeAuditLog } from "@/actions/admin/audit";

const CreateOrganizationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  country: z.string().trim().max(120).optional().nullable(),
});

const UpdateUserAssignmentSchema = z.object({
  user_id: z.string().uuid(),
  org_id: z.string().uuid().nullable(),
  role: z.enum(["customer", "admin"]),
  full_name: z.string().trim().max(200).optional().nullable(),
});

export async function createOrganizationAction(input: unknown) {
  const parsed = CreateOrganizationSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("organizations")
    .insert({
      name: parsed.data.name,
      country: parsed.data.country ?? null,
      created_at: now,
    })
    .select("id, name, country, created_at")
    .maybeSingle();

  if (error || !data) return { error: error?.message ?? "Failed to create organization." };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: data.id as string,
    case_id: null,
    action: "organization.create",
    changes: data,
  });

  revalidatePath("/admin/organizations");
  return { ok: true, organization: data };
}

export async function updateUserAssignmentAction(input: unknown) {
  const parsed = UpdateUserAssignmentSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const payload = {
    org_id: parsed.data.org_id,
    role: parsed.data.role,
    full_name: parsed.data.full_name ?? null,
  };

  const { error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", parsed.data.user_id);

  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: parsed.data.org_id,
    case_id: null,
    action: "profile.assign_org_role",
    changes: { user_id: parsed.data.user_id, ...payload },
  });

  revalidatePath("/admin/organizations");
  return { ok: true };
}

