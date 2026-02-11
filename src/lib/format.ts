export function formatCaseNumber(n: string | null) {
  return n ?? "Unassigned";
}

export function normalizeUrls(input: string) {
  return input
    .split(/\r?\n|,/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function safeText(s: unknown) {
  if (typeof s !== "string") return "";
  return s;
}

