import { z } from "zod";

export const CaseTypeEnum = z.enum([
  "LITERARY_WORKS",
  "MUSICAL_WORKS",
  "AUDIOVISUAL_WORKS",
  "ARTISTIC_WORKS",
  "DRAMATIC_WORKS",
  "COMPUTER_PROGRAMS",
  "DERIVATIVE_WORKS",
]);

export const WorkTypeEnum = z.enum([
  "LITERARY_WORKS",
  "MUSICAL_WORKS",
  "AUDIOVISUAL_WORKS",
  "ARTISTIC_WORKS",
  "DRAMATIC_WORKS",
  "COMPUTER_PROGRAMS",
  "DERIVATIVE_WORKS",
]);

export const PlatformCategoryEnum = z.enum([
  "SOCIAL",
  "SEARCH",
  "HOSTING",
  "APP_STORE",
  "WEBSITE",
  "OTHER",
]);

export const CaseStatusEnum = z.enum([
  "submitted",
  "pending",
  "removed",
  "rejected",
  "counter_notice",
  "appealed",
  "closed",
]);

export const TemplateChannelEnum = z.enum(["EMAIL", "WEBFORM", "DMCA_GENERIC"]);

export const ReportedUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL (including https://).");
