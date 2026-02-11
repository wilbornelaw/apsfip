"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  banCustomerAction,
  deleteCustomerAccountAction,
  unbanCustomerAction,
} from "@/actions/admin/organizations";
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

export function CustomerLifecycleDialog(props: {
  userId: string;
  role: "customer" | "admin";
  isBanned: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [reason, setReason] = React.useState("");

  if (props.role !== "customer") return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Lifecycle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Customer lifecycle actions</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            User ID: {props.userId}
          </div>

          {props.isBanned ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              This customer is currently banned.
            </div>
          ) : null}

          {!props.isBanned ? (
            <div className="space-y-2">
              <Label>Ban reason (optional)</Label>
              <Textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Internal reason for ban"
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>

            {props.isBanned ? (
              <Button
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await unbanCustomerAction({ user_id: props.userId });
                    if (res?.error) {
                      toast.error(res.error);
                      return;
                    }
                    toast.success("Customer unbanned.");
                    setOpen(false);
                  });
                }}
              >
                {pending ? "Working..." : "Unban customer"}
              </Button>
            ) : (
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await banCustomerAction({
                      user_id: props.userId,
                      reason: reason || null,
                    });
                    if (res?.error) {
                      toast.error(res.error);
                      return;
                    }
                    toast.success("Customer banned.");
                    setOpen(false);
                    setReason("");
                  });
                }}
              >
                {pending ? "Working..." : "Ban customer"}
              </Button>
            )}

            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const ok = window.confirm(
                    "Delete this customer account? This will remove their auth user.",
                  );
                  if (!ok) return;
                  const res = await deleteCustomerAccountAction({
                    user_id: props.userId,
                  });
                  if (res?.error) {
                    toast.error(res.error);
                    return;
                  }
                  toast.success("Customer deleted.");
                  setOpen(false);
                });
              }}
            >
              {pending ? "Working..." : "Delete customer"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

