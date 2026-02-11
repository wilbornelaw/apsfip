import { z } from "zod";
import { CaseTypeEnum, ReportedUrlSchema } from "@/lib/validation/common";

export const CreateWorkSchema = z.object({
  title: z.string().trim().min(1).max(300),
  work_type: CaseTypeEnum,
  author: z.string().trim().max(200).optional().nullable(),
  release_date: z.string().trim().optional().nullable(), // ISO date or empty
  ownership_basis: z.string().trim().max(500).optional().nullable(),
  reference_urls: z.array(ReportedUrlSchema).default([]),
  notes: z.string().trim().max(5000).optional().nullable(),
});

export type CreateWorkInput = z.infer<typeof CreateWorkSchema>;

