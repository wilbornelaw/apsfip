import type { CaseType } from "@/lib/db/types";

export const CASE_TYPE_OPTIONS: Array<{ value: CaseType; label: string }> = [
  { value: "LITERARY_WORKS", label: "Literary Works" },
  { value: "MUSICAL_WORKS", label: "Musical Works" },
  { value: "AUDIOVISUAL_WORKS", label: "Audiovisual Works" },
  { value: "ARTISTIC_WORKS", label: "Artistic Works" },
  { value: "DRAMATIC_WORKS", label: "Dramatic Works" },
  { value: "COMPUTER_PROGRAMS", label: "Computer Programs" },
  { value: "DERIVATIVE_WORKS", label: "Derivative Works" },
];

export const CASE_TYPE_LABELS: Record<CaseType, string> = Object.fromEntries(
  CASE_TYPE_OPTIONS.map((x) => [x.value, x.label]),
) as Record<CaseType, string>;

export function formatCaseTypeLabel(value: string | null | undefined) {
  if (!value) return "-";
  return CASE_TYPE_LABELS[value as CaseType] ?? value;
}

