import { Badge } from "@/components/ui/badge";
import type { CaseStatus } from "@/lib/db/types";
import { CASE_STATUS_META } from "@/lib/status";
import { cn } from "@/lib/utils";

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const conf = CASE_STATUS_META[status];
  return (
    <Badge
      variant="outline"
      className={cn("border font-medium", conf?.badgeClass ?? "")}
    >
      {conf?.label ?? status}
    </Badge>
  );
}
