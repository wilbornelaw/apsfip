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

const CreateCustomerAccountSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  full_name: z.string().trim().max(200).optional().nullable(),
  role: z.enum(["customer", "admin"]).default("customer"),
  org_id: z.string().uuid().optional().nullable(),
  create_org: z.boolean().default(false),
  org_name: z.string().trim().max(200).optional().nullable(),
  org_country: z.string().trim().max(120).optional().nullable(),
});

const BanCustomerSchema = z.object({
  user_id: z.string().uuid(),
  reason: z.string().trim().max(1000).optional().nullable(),
});

const UnbanCustomerSchema = z.object({
  user_id: z.string().uuid(),
});

const DeleteCustomerSchema = z.object({
  user_id: z.string().uuid(),
});

const DeleteOrganizationSchema = z.object({
  org_id: z.string().uuid(),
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

export async function createCustomerAccountAction(input: unknown) {
  const parsed = CreateCustomerAccountSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  let finalOrgId = parsed.data.org_id ?? null;

  if (parsed.data.create_org) {
    if (!parsed.data.org_name || parsed.data.org_name.trim().length === 0) {
      return { error: "Organization name is required when creating a new organization." };
    }
    const { data: org, error: orgErr } = await supabase
      .from("organizations")
      .insert({
        name: parsed.data.org_name,
        country: parsed.data.org_country ?? null,
        created_at: new Date().toISOString(),
      })
      .select("id, name, country")
      .maybeSingle();
    if (orgErr || !org) {
      return { error: orgErr?.message ?? "Failed to create organization." };
    }
    finalOrgId = org.id as string;

    await writeAuditLog({
      actor_id: admin.id,
      actor_role: admin.role,
      org_id: finalOrgId,
      case_id: null,
      action: "organization.create",
      changes: org,
    });
  }

  if (parsed.data.role === "customer" && !finalOrgId) {
    return { error: "Customers must be assigned to an organization." };
  }

  const { data: created, error: authErr } = await supabase.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name ?? null,
    },
  });

  if (authErr || !created.user) {
    return { error: authErr?.message ?? "Failed to create auth user." };
  }

  const { error: profileErr } = await supabase.from("profiles").upsert({
    id: created.user.id,
    org_id: finalOrgId,
    full_name: parsed.data.full_name ?? null,
    role: parsed.data.role,
  });

  if (profileErr) return { error: profileErr.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: finalOrgId,
    case_id: null,
    action: "user.create",
    changes: {
      user_id: created.user.id,
      email: parsed.data.email,
      role: parsed.data.role,
      org_id: finalOrgId,
      full_name: parsed.data.full_name ?? null,
    },
  });

  revalidatePath("/admin/organizations");
  return { ok: true, user_id: created.user.id, org_id: finalOrgId };
}

export async function banCustomerAction(input: unknown) {
  const parsed = BanCustomerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  if (admin.id === parsed.data.user_id) return { error: "You cannot ban your own account." };
  const supabase = createSupabaseServiceClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role, org_id")
    .eq("id", parsed.data.user_id)
    .maybeSingle();
  if (!target) return { error: "User profile not found." };
  if (target.role !== "customer") return { error: "Only customer accounts can be banned." };

  const update = {
    is_banned: true,
    banned_reason: parsed.data.reason ?? null,
    banned_at: new Date().toISOString(),
    banned_by: admin.id,
  };

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", parsed.data.user_id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: target.org_id ?? null,
    case_id: null,
    action: "customer.ban",
    changes: { user_id: parsed.data.user_id, ...update },
  });

  revalidatePath("/admin/organizations");
  return { ok: true };
}

export async function unbanCustomerAction(input: unknown) {
  const parsed = UnbanCustomerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role, org_id")
    .eq("id", parsed.data.user_id)
    .maybeSingle();
  if (!target) return { error: "User profile not found." };
  if (target.role !== "customer") return { error: "Only customer accounts can be unbanned here." };

  const update = {
    is_banned: false,
    banned_reason: null as string | null,
    banned_at: null as string | null,
    banned_by: null as string | null,
  };

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", parsed.data.user_id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: target.org_id ?? null,
    case_id: null,
    action: "customer.unban",
    changes: { user_id: parsed.data.user_id },
  });

  revalidatePath("/admin/organizations");
  return { ok: true };
}

export async function deleteCustomerAccountAction(input: unknown) {
  const parsed = DeleteCustomerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  if (admin.id === parsed.data.user_id) return { error: "You cannot delete your own account." };
  const supabase = createSupabaseServiceClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, role, org_id")
    .eq("id", parsed.data.user_id)
    .maybeSingle();
  if (!target) return { error: "User profile not found." };
  if (target.role !== "customer") return { error: "Only customer accounts can be deleted here." };

  const { count: createdCasesCount, error: createdCasesErr } = await supabase
    .from("cases")
    .select("*", { count: "exact", head: true })
    .eq("created_by", parsed.data.user_id);
  if (createdCasesErr) return { error: createdCasesErr.message };
  if ((createdCasesCount ?? 0) > 0) {
    return {
      error: `Cannot delete this customer because they created ${createdCasesCount} case(s). Reassign or remove those case references first, or ban the account instead.`,
    };
  }

  const { error } = await supabase.auth.admin.deleteUser(parsed.data.user_id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: target.org_id ?? null,
    case_id: null,
    action: "customer.delete",
    changes: { user_id: parsed.data.user_id },
  });

  revalidatePath("/admin/organizations");
  return { ok: true };
}

export async function deleteOrganizationAction(input: unknown) {
  const parsed = DeleteOrganizationSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("id, name")
    .eq("id", parsed.data.org_id)
    .maybeSingle();
  if (!org) return { error: "Organization not found." };

  const { count: userCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("org_id", parsed.data.org_id);

  const { count: caseCount } = await supabase
    .from("cases")
    .select("*", { count: "exact", head: true })
    .eq("org_id", parsed.data.org_id);

  const { count: workCount } = await supabase
    .from("works")
    .select("*", { count: "exact", head: true })
    .eq("org_id", parsed.data.org_id);

  const impact = {
    organization_id: parsed.data.org_id,
    organization_name: org.name,
    linked_users: userCount ?? 0,
    linked_cases: caseCount ?? 0,
    linked_works: workCount ?? 0,
  };

  const { error } = await supabase
    .from("organizations")
    .delete()
    .eq("id", parsed.data.org_id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: null,
    case_id: null,
    action: "organization.delete",
    changes: impact,
  });

  revalidatePath("/admin/organizations");
  return { ok: true, impact };
}
