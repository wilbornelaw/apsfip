"use client";

import * as React from "react";
import { toast } from "sonner";
import { updateUserAssignmentAction } from "@/actions/admin/organizations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type OrganizationOption = {
  id: string;
  name: string;
};

export function UserAssignmentDialog(props: {
  user: {
    id: string;
    org_id: string | null;
    full_name: string | null;
    role: "customer" | "admin";
  };
  organizations: OrganizationOption[];
}) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [role, setRole] = React.useState<"customer" | "admin">(props.user.role);
  const [orgId, setOrgId] = React.useState<string>(props.user.org_id ?? "__none__");
  const [fullName, setFullName] = React.useState<string>(props.user.full_name ?? "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Assign
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Assign organization and role</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            User ID: {props.user.id}
          </div>

          <div className="space-y-2">
            <Label>Full name (optional)</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as "customer" | "admin")}>
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="customer">customer</SelectItem>
                <SelectItem value="admin">admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Organization</Label>
            <Select value={orgId} onValueChange={setOrgId}>
              <SelectTrigger>
                <SelectValue placeholder="Select organization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No organization</SelectItem>
                {props.organizations.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const res = await updateUserAssignmentAction({
                    user_id: props.user.id,
                    role,
                    org_id: orgId === "__none__" ? null : orgId,
                    full_name: fullName || null,
                  });
                  if (res?.error) {
                    toast.error(res.error);
                    return;
                  }
                  toast.success("User assignment updated.");
                  setOpen(false);
                });
              }}
            >
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

