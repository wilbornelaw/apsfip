"use client";

import * as React from "react";
import { toast } from "sonner";
import { requestWorkDeletionAction } from "@/actions/works";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function RequestWorkDeleteButton(props: {
  workId: string;
  title: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  if (props.disabled) {
    return (
      <Button size="sm" variant="secondary" disabled>
        Deletion requested
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Request deletion
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Request work deletion</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/20 px-3 py-2 text-sm text-muted-foreground">
            This sends a request to admin. The work stays visible until approved.
          </div>
          <div className="text-sm">
            Work: <span className="font-medium">{props.title}</span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const res = await requestWorkDeletionAction({ work_id: props.workId });
                  if (res?.error) {
                    toast.error(res.error);
                    return;
                  }
                  toast.success("Deletion request submitted.");
                  setOpen(false);
                });
              }}
            >
              {pending ? "Submitting..." : "Submit request"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

