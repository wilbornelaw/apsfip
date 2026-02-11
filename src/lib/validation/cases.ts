import { z } from "zod";
import { CaseTypeEnum, ReportedUrlSchema } from "@/lib/validation/common";

export const CreateCaseSchema = z.object({
  case_type: CaseTypeEnum,
  platform_id: z.string().uuid(),
  work_ids: z.array(z.string().uuid()).default([]),
  reported_urls: z.array(ReportedUrlSchema).min(1, "Add at least 1 URL."),
  description: z.string().trim().min(1, "Description is required.").max(5000),
  claimant_name: z.string().trim().min(1, "Name is required.").max(200),
  claimant_email: z.string().trim().email("Enter a valid email."),
  claimant_company: z.string().trim().max(200).optional().nullable(),
  jurisdiction: z.string().trim().max(120).optional().nullable(),
});

export type CreateCaseInput = z.infer<typeof CreateCaseSchema>;

export const UpdateCaseAttachmentsSchema = z.object({
  case_id: z.string().uuid(),
  attachments: z
    .array(
      z.object({
        path: z.string().min(1),
        name: z.string().min(1),
        size: z.number().int().nonnegative(),
        contentType: z.string().min(1),
        uploadedAt: z.string().min(1),
      }),
    )
    .default([]),
});

export type UpdateCaseAttachmentsInput = z.infer<
  typeof UpdateCaseAttachmentsSchema
>;

