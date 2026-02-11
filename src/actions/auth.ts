"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function loginWithPasswordAction(input: {
  email: string;
  password: string;
}) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) return { error: error.message };

  // Best-effort role-based redirect.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_banned, banned_reason")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.is_banned) {
      await supabase.auth.signOut();
      return {
        error:
          profile.banned_reason?.trim().length
            ? `Account access is disabled: ${profile.banned_reason}`
            : "Account access is disabled. Contact an administrator.",
      };
    }

    redirect(profile?.role === "admin" ? "/admin" : "/app");
  }

  redirect("/app");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
