"use client";

import * as React from "react";
import { toast } from "sonner";
import { deleteOrganizationAction } from "@/actions/admin/organizations";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DeleteOrganizationDialog(props: {
  organization: {
    id: string;
    name: string;
  };
}) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [confirmName, setConfirmName] = React.useState("");

  const canDelete = confirmName.trim() === props.organization.name;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Delete organization</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            This removes the organization record. Existing users linked to this
            organization will become unassigned (`org_id = null`).
          </div>

          <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            Organization: {props.organization.name}
          </div>

          <div className="space-y-2">
            <Label>
              Type <span className="font-semibold">{props.organization.name}</span> to
              confirm
            </Label>
            <Input
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={props.organization.name}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending || !canDelete}
              onClick={() => {
                startTransition(async () => {
                  const res = await deleteOrganizationAction({
                    org_id: props.organization.id,
                  });
                  if (res?.error) {
                    toast.error(res.error);
                    return;
                  }
                  toast.success("Organization deleted.");
                  setConfirmName("");
                  setOpen(false);
                });
              }}
            >
              {pending ? "Deleting..." : "Delete organization"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
