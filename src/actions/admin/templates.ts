"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { TemplateChannelEnum } from "@/lib/validation/common";
import { writeAuditLog } from "@/actions/admin/audit";

const TemplateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  channel: TemplateChannelEnum,
  subject: z.string().trim().max(500).optional().nullable(),
  body: z.string().trim().min(1).max(20000),
  is_active: z.boolean().default(true),
});

export async function upsertTemplateAction(input: unknown) {
  const parsed = TemplateSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };
  const admin = await requireAdmin();

  const supabase = createSupabaseServiceClient();
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: parsed.data.id,
    name: parsed.data.name,
    channel: parsed.data.channel,
    subject: parsed.data.subject ?? null,
    body: parsed.data.body,
    is_active: parsed.data.is_active,
    updated_at: now,
  };

  const { error } = await supabase.from("notice_templates").upsert(payload);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: null,
    case_id: null,
    action: "template.upsert",
    changes: payload,
  });

  revalidatePath("/admin/templates");
  revalidatePath("/app/templates");
  return { ok: true };
}

export async function deleteTemplateAction(input: unknown) {
  const parsed = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };
  const admin = await requireAdmin();

  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.from("notice_templates").delete().eq("id", parsed.data.id);
  if (error) return { error: error.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: null,
    case_id: null,
    action: "template.delete",
    changes: { id: parsed.data.id },
  });

  revalidatePath("/admin/templates");
  revalidatePath("/app/templates");
  return { ok: true };
}
