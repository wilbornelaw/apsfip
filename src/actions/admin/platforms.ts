"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { PlatformCategoryEnum } from "@/lib/validation/common";
import { writeAuditLog } from "@/actions/admin/audit";

const PlatformSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  category: PlatformCategoryEnum,
  icon_key: z.string().trim().max(120).optional().nullable(),
  is_active: z.boolean().default(true),
});

export async function upsertPlatformAction(input: unknown) {
  const parsed = PlatformSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };
  const admin = await requireAdmin();

  const supabase = createSupabaseServiceClient();
  const payload: Record<string, unknown> = {
    id: parsed.data.id,
    name: parsed.data.name,
    category: parsed.data.category,
    icon_key: parsed.data.icon_key ?? null,
    is_active: parsed.data.is_active,
  };

  const { error } = await supabase.from("platforms").upsert(payload);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: null,
    case_id: null,
    action: "platform.upsert",
    changes: payload,
  });

  revalidatePath("/admin/platforms");
  return { ok: true };
}

export async function deletePlatformAction(input: unknown) {
  const parsed = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };
  const admin = await requireAdmin();

  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.from("platforms").delete().eq("id", parsed.data.id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: null,
    case_id: null,
    action: "platform.delete",
    changes: { id: parsed.data.id },
  });

  revalidatePath("/admin/platforms");
  return { ok: true };
}
