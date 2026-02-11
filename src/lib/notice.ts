import { safeText } from "@/lib/format";

type Vars = Record<string, string>;

function listLines(items: string[]) {
  return items.length ? items.map((u) => `- ${u}`).join("\n") : "";
}

export function buildNoticeVariables(input: {
  case_number: string | null;
  status: string;
  case_type: string;
  platform_name_snapshot: string;
  platform_category_snapshot: string;
  description: string | null;
  reported_urls: string[];
  claimant_name: string | null;
  claimant_email: string | null;
  claimant_company: string | null;
  jurisdiction: string | null;
}) {
  const vars: Vars = {
    case_number: safeText(input.case_number) || "AP-UNASSIGNED",
    status: safeText(input.status),
    case_type: safeText(input.case_type),
    platform_name: safeText(input.platform_name_snapshot),
    platform_category: safeText(input.platform_category_snapshot),
    claimant_name: safeText(input.claimant_name),
    claimant_email: safeText(input.claimant_email),
    claimant_company: safeText(input.claimant_company),
    jurisdiction: safeText(input.jurisdiction),
    description: safeText(input.description),
    reported_urls: listLines(input.reported_urls),
    reported_urls_inline: input.reported_urls.join(", "),
  };
  return vars;
}

// Minimal templating: {{var}} replacement only. No conditionals, no code execution.
export function renderTemplateText(template: string, vars: Vars) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : "",
  );
}

