import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PlatformRow, WorkRow } from "@/lib/db/types";
import { CreateCaseForm } from "@/components/cases/create-case-form";

export default async function NewCasePage() {
  const profile = await requireProfile();
  if (!profile.org_id) {
    return (
      <div className="rounded-2xl border bg-background p-6 text-sm text-muted-foreground">
        Your user is not assigned to an organization. Ask an admin to set your `profiles.org_id`.
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: platforms } = await supabase
    .from("platforms")
    .select("*")
    .eq("is_active", true)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  const { data: works } = await supabase
    .from("works")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Create a case
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use alleged infringement language and provide the reported URLs and supporting context.
        </p>
      </div>

      <CreateCaseForm
        orgId={profile.org_id}
        platforms={(platforms ?? []) as PlatformRow[]}
        works={(works ?? []) as WorkRow[]}
      />
    </div>
  );
}
