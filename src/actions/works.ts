"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CreateWorkSchema } from "@/lib/validation/works";

export async function createWorkAction(input: unknown) {
  const parsed = CreateWorkSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const profile = await requireProfile();
  if (!profile.org_id) return { error: "Your account is not assigned to an organization." };

  const supabase = await createSupabaseServerClient();
  const now = new Date().toISOString();

  const { error } = await supabase.from("works").insert({
    org_id: profile.org_id,
    title: parsed.data.title,
    work_type: parsed.data.work_type,
    author: parsed.data.author ?? null,
    release_date: parsed.data.release_date || null,
    ownership_basis: parsed.data.ownership_basis ?? null,
    reference_urls: parsed.data.reference_urls,
    notes: parsed.data.notes ?? null,
    created_at: now,
  });

  if (error) return { error: error.message };
  revalidatePath("/app/library");
  revalidatePath("/app");
  return { ok: true };
}
