"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { CreateWorkSchema } from "@/lib/validation/works";
import { writeAuditLog } from "@/actions/admin/audit";

const ApproveSchema = z.object({
  request_id: z.string().uuid(),
});

const RejectSchema = z.object({
  request_id: z.string().uuid(),
  admin_note: z.string().trim().max(2000).optional().nullable(),
});

type WorkRequestRow = {
  id: string;
  org_id: string;
  request_type: "add" | "delete";
  status: "pending" | "approved" | "rejected";
  requested_by: string;
  work_id: string | null;
  payload: unknown;
};

function mapLegacyWorkType(value: unknown) {
  switch (value) {
    case "MOVIE_TV":
      return "AUDIOVISUAL_WORKS";
    case "MUSIC_AUDIO":
      return "MUSICAL_WORKS";
    case "SOFTWARE_GAME":
      return "COMPUTER_PROGRAMS";
    case "IMAGE_PHOTO":
      return "ARTISTIC_WORKS";
    case "ARTICLE_TEXT":
    case "OTHER":
      return "LITERARY_WORKS";
    default:
      return value;
  }
}

export async function approveWorkRequestAction(input: unknown) {
  const parsed = ApproveSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const { data: req, error: reqErr } = await supabase
    .from("work_change_requests")
    .select("id, org_id, request_type, status, requested_by, work_id, payload")
    .eq("id", parsed.data.request_id)
    .maybeSingle();
  if (reqErr) return { error: reqErr.message };
  if (!req) return { error: "Request not found." };

  const request = req as WorkRequestRow;
  if (request.status !== "pending") {
    return { error: "Only pending requests can be approved." };
  }

  const now = new Date().toISOString();
  const markApproved = async () => {
    const { error: updateErr } = await supabase
      .from("work_change_requests")
      .update({
        status: "approved",
        reviewed_by: admin.id,
        reviewed_at: now,
        updated_at: now,
      })
      .eq("id", request.id);
    return updateErr;
  };

  if (request.request_type === "add") {
    const normalizedPayload =
      request.payload && typeof request.payload === "object"
        ? {
            ...(request.payload as Record<string, unknown>),
            work_type: mapLegacyWorkType(
              (request.payload as Record<string, unknown>).work_type,
            ),
          }
        : request.payload;

    const payload = CreateWorkSchema.safeParse(normalizedPayload);
    if (!payload.success) return { error: "Request payload is invalid." };

    const insertPayload = {
      org_id: request.org_id,
      title: payload.data.title,
      work_type: payload.data.work_type,
      author: payload.data.author ?? null,
      release_date: payload.data.release_date || null,
      ownership_basis: payload.data.ownership_basis ?? null,
      reference_urls: payload.data.reference_urls,
      attachments: payload.data.attachments,
      notes: payload.data.notes ?? null,
      created_at: new Date().toISOString(),
    };

    let { error: insertErr } = await supabase.from("works").insert(insertPayload);

    // Backward compatibility: if DB migration for works.attachments wasn't applied yet,
    // retry insert without attachments so approvals can proceed.
    if (
      insertErr &&
      insertErr.message.includes("Could not find the 'attachments' column")
    ) {
      const { attachments: _ignored, ...legacyPayload } = insertPayload;
      const retry = await supabase.from("works").insert(legacyPayload);
      insertErr = retry.error;
    }

    if (insertErr) return { error: insertErr.message };

    const updateErr = await markApproved();
    if (updateErr) return { error: updateErr.message };
  } else if (request.request_type === "delete") {
    if (!request.work_id) return { error: "Delete request is missing work_id." };

    // Mark approved first so FK ON DELETE SET NULL does not violate pending-delete constraint.
    const updateErr = await markApproved();
    if (updateErr) return { error: updateErr.message };

    const { error: deleteErr } = await supabase
      .from("works")
      .delete()
      .eq("id", request.work_id)
      .eq("org_id", request.org_id);
    if (deleteErr) return { error: deleteErr.message };
  } else {
    return { error: "Unsupported request type." };
  }

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: request.org_id,
    case_id: null,
    action: "work.request_approve",
    changes: {
      request_id: request.id,
      request_type: request.request_type,
      work_id: request.work_id,
    },
  });

  revalidatePath("/app/library");
  revalidatePath("/admin/library-approvals");
  return { ok: true };
}

export async function rejectWorkRequestAction(input: unknown) {
  const parsed = RejectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.message };

  const admin = await requireAdmin();
  const supabase = createSupabaseServiceClient();

  const { data: req, error: reqErr } = await supabase
    .from("work_change_requests")
    .select("id, org_id, request_type, status, work_id")
    .eq("id", parsed.data.request_id)
    .maybeSingle();
  if (reqErr) return { error: reqErr.message };
  if (!req) return { error: "Request not found." };
  if (req.status !== "pending") return { error: "Only pending requests can be rejected." };

  const now = new Date().toISOString();
  const { error: updateErr } = await supabase
    .from("work_change_requests")
    .update({
      status: "rejected",
      admin_note: parsed.data.admin_note ?? null,
      reviewed_by: admin.id,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", req.id);
  if (updateErr) return { error: updateErr.message };

  await writeAuditLog({
    actor_id: admin.id,
    actor_role: admin.role,
    org_id: req.org_id as string,
    case_id: null,
    action: "work.request_reject",
    changes: {
      request_id: req.id,
      request_type: req.request_type,
      work_id: req.work_id,
      admin_note: parsed.data.admin_note ?? null,
    },
  });

  revalidatePath("/app/library");
  revalidatePath("/admin/library-approvals");
  return { ok: true };
}
