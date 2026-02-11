"use server";

import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function writeAuditLog(input: {
  actor_id: string | null;
  actor_role: string | null;
  org_id: string | null;
  case_id: string | null;
  action: string;
  changes: unknown;
}) {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.from("audit_logs").insert({
    actor_id: input.actor_id,
    actor_role: input.actor_role,
    org_id: input.org_id,
    case_id: input.case_id,
    action: input.action,
    changes: input.changes,
    created_at: new Date().toISOString(),
  });
  if (error) {
    // Avoid breaking primary operations because of logging.
    console.error("audit_logs insert failed:", error.message);
  }
}

