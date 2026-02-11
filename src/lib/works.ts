import type { WorkType } from "@/lib/db/types";

export const WORK_TYPE_OPTIONS: Array<{
  value: WorkType;
  label: string;
  examples: string[];
}> = [
  {
    value: "LITERARY_WORKS",
    label: "Literary Works",
    examples: [
      "Books",
      "Articles",
      "Research papers",
      "Blog posts",
      "Written documents",
      "Computer source code",
    ],
  },
  {
    value: "MUSICAL_WORKS",
    label: "Musical Works",
    examples: ["Songs", "Instrumental music", "Lyrics"],
  },
  {
    value: "AUDIOVISUAL_WORKS",
    label: "Audiovisual Works",
    examples: ["Movies", "YouTube videos", "TV shows", "Recorded livestreams"],
  },
  {
    value: "ARTISTIC_WORKS",
    label: "Artistic Works",
    examples: ["Paintings", "Graphic designs", "Logos (if sufficiently creative)", "Photographs"],
  },
  {
    value: "DRAMATIC_WORKS",
    label: "Dramatic Works",
    examples: ["Scripts", "Stage plays", "Recorded performances"],
  },
  {
    value: "COMPUTER_PROGRAMS",
    label: "Computer Programs",
    examples: ["Software", "Applications", "Website code", "Video games"],
  },
  {
    value: "DERIVATIVE_WORKS",
    label: "Derivative Works",
    examples: ["Translations", "Adaptations", "Authorized remixes"],
  },
];

export const WORK_TYPE_LABELS: Record<WorkType, string> = Object.fromEntries(
  WORK_TYPE_OPTIONS.map((x) => [x.value, x.label]),
) as Record<WorkType, string>;

export function formatWorkTypeLabel(value: string | null | undefined) {
  if (!value) return "-";
  return WORK_TYPE_LABELS[value as WorkType] ?? value;
}

