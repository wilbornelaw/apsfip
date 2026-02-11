import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export type ProfileRole = "customer" | "admin";

export type Profile = {
  id: string;
  org_id: string | null;
  full_name: string | null;
  role: ProfileRole;
  is_banned?: boolean;
  banned_reason?: string | null;
  created_at: string;
};

export const getUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
});

export const getProfile = cache(async () => {
  const user = await getUser();
  if (!user) return null;

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, org_id, full_name, role, is_banned, banned_reason, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) return (existing as Profile) ?? null;

  // If the auth trigger wasn't installed (or failed earlier), the user may not have a profile row.
  // Create a minimal profile using service role, but never overwrite an existing row/role.
  const service = createSupabaseServiceClient();
  const { error: createErr } = await service.from("profiles").upsert(
    {
      id: user.id,
    },
    {
      onConflict: "id",
      ignoreDuplicates: true,
    },
  );
  if (createErr) {
    throw new Error(`Failed to auto-create profile row: ${createErr.message}`);
  }

  const { data: created } = await supabase
    .from("profiles")
    .select("id, org_id, full_name, role, is_banned, banned_reason, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (created as Profile | null) ?? null;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireProfile() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.is_banned) redirect("/login?banned=1");
  return profile;
}

export async function requireAdmin() {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/app");
  return profile;
}
