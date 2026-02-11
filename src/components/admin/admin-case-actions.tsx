"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";

import type { CaseRow, NoticeTemplateRow } from "@/lib/db/types";
import { buildNoticeVariables, renderTemplateText } from "@/lib/notice";
import { assignCaseNumberAction, updateCaseStatusAction } from "@/actions/admin/cases";
import { CASE_STATUS_META } from "@/lib/status";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function AdminCaseActions(props: {
  c: CaseRow;
  templates: NoticeTemplateRow[];
}) {
  const defaultPrefix = React.useMemo(
    () => `AP-${new Date().getUTCFullYear()}-`,
    [],
  );
  const [pending, startTransition] = React.useTransition();
  const [status, setStatus] = React.useState<string>(props.c.status);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [manualCaseNumber, setManualCaseNumber] = React.useState(defaultPrefix);
  const [rejectionReason, setRejectionReason] = React.useState(props.c.rejection_reason ?? "");
  const [counterSummary, setCounterSummary] = React.useState(props.c.counter_notice_summary ?? "");
  const [deadlineDate, setDeadlineDate] = React.useState(props.c.deadline_date ?? "");
  const [adminNotes, setAdminNotes] = React.useState(props.c.admin_notes ?? "");
  const [platformResponse, setPlatformResponse] = React.useState(props.c.platform_response ?? "");
  const [templateId, setTemplateId] = React.useState<string>(
    props.templates[0]?.id ?? "",
  );

  const selectedTemplate =
    props.templates.find((t) => t.id === templateId) ?? props.templates[0] ?? null;

  const vars = buildNoticeVariables({
    case_number: props.c.case_number,
    status: props.c.status,
    case_type: props.c.case_type,
    platform_name_snapshot: props.c.platform_name_snapshot,
    platform_category_snapshot: props.c.platform_category_snapshot,
    description: props.c.description,
    reported_urls: props.c.reported_urls,
    claimant_name: props.c.claimant_name,
    claimant_email: props.c.claimant_email,
    claimant_company: props.c.claimant_company,
    jurisdiction: props.c.jurisdiction,
  });

  const previewSubject = selectedTemplate?.subject
    ? renderTemplateText(selectedTemplate.subject, vars)
    : "";
  const previewBody = selectedTemplate?.body
    ? renderTemplateText(selectedTemplate.body, vars)
    : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Admin action panel</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">Assign case number</div>
              <div className="text-xs text-muted-foreground">
                Format: AP-YYYY-XXXXXX. Numeric sequence can be any length.
              </div>
            </div>
            <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
              <DialogTrigger asChild>
                <Button disabled={pending || Boolean(props.c.case_number)}>
                  {props.c.case_number ? "Assigned" : "Assign"}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                  <DialogTitle>Assign case number</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Case number</Label>
                    <Input
                      value={manualCaseNumber}
                      onChange={(e) => setManualCaseNumber(e.target.value)}
                      placeholder={`${defaultPrefix}XXXXXX`}
                    />
                    <div className="text-xs text-muted-foreground">
                      Required format: AP-YYYY-NNN... (numeric sequence with no length limit).
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="secondary" onClick={() => setAssignOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          const value = manualCaseNumber.trim();
                          if (!/^AP-\d{4}-\d+$/.test(value)) {
                            toast.error("Case number must match AP-YYYY-<numeric-sequence>.");
                            return;
                          }
                          const res = await assignCaseNumberAction({
                            case_id: props.c.id,
                            case_number: value,
                          });
                          if (res?.error) {
                            toast.error(res.error);
                            return;
                          }
                          toast.success(`Assigned ${res.case_number}`);
                          setAssignOpen(false);
                          setManualCaseNumber(defaultPrefix);
                        });
                      }}
                    >
                      {pending ? "Assigning..." : "Confirm assign"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div>
            <div className="text-sm font-semibold">Update status</div>
            <div className="text-xs text-muted-foreground">
              Admin-only transitions beyond Submitted.
            </div>
          </div>

          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {(
                    [
                      "pending",
                      "removed",
                      "rejected",
                      "counter_notice",
                      "appealed",
                      "closed",
                    ] as const
                  ).map((s) => (
                    <SelectItem key={s} value={s}>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${CASE_STATUS_META[s].dotClass}`}
                          aria-hidden
                        />
                        {CASE_STATUS_META[s].label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {status === "rejected" ? (
              <div className="space-y-2">
                <Label>Rejection reason (required)</Label>
                <Textarea
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
            ) : null}

            {status === "counter_notice" ? (
              <div className="grid gap-3">
                <div className="space-y-2">
                  <Label>Counter-notice summary (required)</Label>
                  <Textarea
                    rows={4}
                    value={counterSummary}
                    onChange={(e) => setCounterSummary(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Deadline date (required)</Label>
                  <Input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                  />
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label>Admin notes (private)</Label>
              <Textarea
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Platform response (optional)</Label>
              <Textarea
                rows={4}
                value={platformResponse}
                onChange={(e) => setPlatformResponse(e.target.value)}
              />
            </div>

            <Button
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const res = await updateCaseStatusAction({
                    case_id: props.c.id,
                    status,
                    rejection_reason: rejectionReason || null,
                    counter_notice_summary: counterSummary || null,
                    deadline_date: deadlineDate || null,
                    admin_notes: adminNotes || null,
                    platform_response: platformResponse || null,
                  });
                  if (res?.error) toast.error(res.error);
                  else toast.success("Case updated.");
                });
              }}
            >
              {pending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">Generate notice</div>
              <div className="text-xs text-muted-foreground">
                Preview variables and open the printable view.
              </div>
            </div>
            <Button asChild variant="secondary">
              <Link href={`/admin/cases/${props.c.id}/notice?template=${templateId}`}>
                Printable
              </Link>
            </Button>
          </div>

          <div className="space-y-2">
            <Label>Template</Label>
            <Select value={templateId} onValueChange={setTemplateId}>
              <SelectTrigger>
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                {props.templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} ({t.channel})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Subject preview</Label>
              <Textarea rows={2} value={previewSubject} readOnly />
            </div>
            <div className="space-y-2">
              <Label>Body preview</Label>
              <Textarea rows={12} value={previewBody} readOnly />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
