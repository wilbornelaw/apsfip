"use client";

import * as React from "react";
import { toast } from "sonner";
import type { CaseAttachment, CaseStatus } from "@/lib/db/types";
import { EvidenceUploader } from "@/components/cases/evidence-uploader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { updateCaseAttachmentsAction } from "@/actions/cases";

export function CaseEvidenceManager(props: {
  orgId: string;
  caseId: string;
  status: CaseStatus;
  initial: CaseAttachment[];
}) {
  const [pending, startTransition] = React.useTransition();
  const [attachments, setAttachments] = React.useState<CaseAttachment[]>(
    props.initial ?? [],
  );
  const [buffer, setBuffer] = React.useState<CaseAttachment[]>([]);

  const canEdit = props.status === "submitted";

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Attachments / proofs</div>
            <div className="text-xs text-muted-foreground">
              {canEdit
                ? "You can add evidence while the case is in Submitted."
                : "Evidence uploads are locked after admin review begins."}
            </div>
          </div>
          <Button
            type="button"
            disabled={!canEdit || pending || buffer.length === 0}
            onClick={() => {
              startTransition(async () => {
                const next = [...attachments, ...buffer];
                const res = await updateCaseAttachmentsAction({
                  case_id: props.caseId,
                  attachments: next,
                });
                if (res?.error) {
                  toast.error(res.error);
                  return;
                }
                toast.success("Attachments saved.");
                setAttachments(next);
                setBuffer([]);
              });
            }}
          >
            {pending ? "Saving..." : "Save new attachments"}
          </Button>
        </div>

        <div className="mt-3 space-y-2 text-sm">
          {attachments.length ? (
            attachments.map((a) => (
              <div
                key={a.path}
                className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2"
              >
                <div className="min-w-0 truncate">{a.name}</div>
                <div className="text-xs text-muted-foreground">
                  {Math.round(a.size / 1024)} KB
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              No attachments.
            </div>
          )}
        </div>
      </Card>

      <EvidenceUploader
        orgId={props.orgId}
        caseId={props.caseId}
        disabled={!canEdit}
        onUploaded={(uploaded) => setBuffer((prev) => [...prev, ...uploaded])}
      />
    </div>
  );
}

