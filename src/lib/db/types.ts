export type PlatformCategory =
  | "SOCIAL"
  | "SEARCH"
  | "HOSTING"
  | "APP_STORE"
  | "WEBSITE"
  | "OTHER";

export type CaseType =
  | "LITERARY_WORKS"
  | "MUSICAL_WORKS"
  | "AUDIOVISUAL_WORKS"
  | "ARTISTIC_WORKS"
  | "DRAMATIC_WORKS"
  | "COMPUTER_PROGRAMS"
  | "DERIVATIVE_WORKS";

export type WorkType =
  | "LITERARY_WORKS"
  | "MUSICAL_WORKS"
  | "AUDIOVISUAL_WORKS"
  | "ARTISTIC_WORKS"
  | "DRAMATIC_WORKS"
  | "COMPUTER_PROGRAMS"
  | "DERIVATIVE_WORKS";

export type CaseStatus =
  | "submitted"
  | "pending"
  | "removed"
  | "rejected"
  | "counter_notice"
  | "appealed"
  | "closed";

export type TemplateChannel = "EMAIL" | "WEBFORM" | "DMCA_GENERIC";

export type PlatformRow = {
  id: string;
  name: string;
  category: PlatformCategory;
  icon_key: string | null;
  is_active: boolean;
  created_at: string;
};

export type WorkRow = {
  id: string;
  org_id: string;
  title: string;
  work_type: WorkType;
  author: string | null;
  release_date: string | null;
  ownership_basis: string | null;
  reference_urls: string[] | null;
  attachments: CaseAttachment[] | null;
  notes: string | null;
  created_at: string;
};

export type CaseAttachment = {
  path: string;
  name: string;
  size: number;
  contentType: string;
  uploadedAt: string;
};

export type CaseRow = {
  id: string;
  org_id: string;
  created_by: string;
  case_number: string | null;
  status: CaseStatus;
  case_type: CaseType;
  platform_id: string;
  platform_name_snapshot: string;
  platform_category_snapshot: PlatformCategory;
  platform_icon_key_snapshot: string | null;
  work_ids: string[];
  reported_urls: string[];
  description: string | null;
  claimant_name: string | null;
  claimant_email: string | null;
  claimant_company: string | null;
  jurisdiction: string | null;
  attachments: CaseAttachment[] | null;
  admin_notes: string | null;
  rejection_reason: string | null;
  platform_response: string | null;
  counter_notice_summary: string | null;
  deadline_date: string | null;
  created_at: string;
  updated_at: string;
};

export type NoticeTemplateRow = {
  id: string;
  name: string;
  channel: TemplateChannel;
  subject: string | null;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type OrganizationRow = {
  id: string;
  name: string;
  country: string | null;
  created_at: string;
};

export type WorkRequestType = "add" | "delete";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export type WorkChangeRequestRow = {
  id: string;
  org_id: string;
  request_type: WorkRequestType;
  status: ApprovalStatus;
  requested_by: string;
  work_id: string | null;
  payload: {
    title?: string;
    work_type?: WorkType;
    author?: string | null;
    release_date?: string | null;
    ownership_basis?: string | null;
    reference_urls?: string[];
    attachments?: CaseAttachment[];
    notes?: string | null;
  };
  customer_reason: string | null;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  org_id: string | null;
  case_id: string | null;
  action: string;
  changes: unknown;
  created_at: string;
};
