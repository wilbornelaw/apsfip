import { z } from "zod";

export const CaseTypeEnum = z.enum([
  "MOVIE_TV",
  "MUSIC_AUDIO",
  "SOFTWARE_GAME",
  "IMAGE_PHOTO",
  "ARTICLE_TEXT",
  "OTHER",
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

