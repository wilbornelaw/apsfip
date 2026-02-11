import type { CaseStatus } from "@/lib/db/types";

export const CASE_STATUS_META: Record<
  CaseStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  submitted: {
    label: "Submitted",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    dotClass: "bg-amber-500",
  },
  pending: {
    label: "Pending",
    badgeClass: "bg-yellow-100 text-yellow-900 border-yellow-200",
    dotClass: "bg-yellow-500",
  },
  removed: {
    label: "Removed",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  rejected: {
    label: "Rejected",
    badgeClass: "bg-rose-100 text-rose-900 border-rose-200",
    dotClass: "bg-rose-500",
  },
  counter_notice: {
    label: "Counter-notice",
    badgeClass: "bg-orange-100 text-orange-900 border-orange-200",
    dotClass: "bg-orange-500",
  },
  appealed: {
    label: "Appealed",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
    dotClass: "bg-sky-500",
  },
  closed: {
    label: "Closed",
    badgeClass: "bg-slate-100 text-slate-900 border-slate-200",
    dotClass: "bg-slate-500",
  },
};

