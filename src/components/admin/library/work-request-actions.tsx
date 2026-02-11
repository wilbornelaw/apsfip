"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  approveWorkRequestAction,
  rejectWorkRequestAction,
} from "@/actions/admin/work-requests";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function WorkRequestActions(props: {
  requestId: string;
  status: "pending" | "approved" | "rejected";
}) {
  const [pending, startTransition] = React.useTransition();
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [adminNote, setAdminNote] = React.useState("");

  if (props.status !== "pending") {
    return <span className="text-xs text-muted-foreground">Reviewed</span>;
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        size="sm"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const res = await approveWorkRequestAction({ request_id: props.requestId });
            if (res?.error) {
              toast.error(res.error);
              return;
            }
            toast.success("Request approved.");
          });
        }}
      >
        Approve
      </Button>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogTrigger asChild>
          <Button size="sm" variant="destructive" disabled={pending}>
            Reject
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Reject request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Admin note (optional)</Label>
              <Textarea
                rows={4}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Why this request is rejected"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setRejectOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await rejectWorkRequestAction({
                      request_id: props.requestId,
                      admin_note: adminNote || null,
                    });
                    if (res?.error) {
                      toast.error(res.error);
                      return;
                    }
                    toast.success("Request rejected.");
                    setRejectOpen(false);
                    setAdminNote("");
                  });
                }}
              >
                {pending ? "Submitting..." : "Confirm reject"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

