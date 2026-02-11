"use client";

import * as React from "react";
import { toast } from "sonner";
import { createCustomerAccountAction } from "@/actions/admin/organizations";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type OrganizationOption = {
  id: string;
  name: string;
};

export function CreateCustomerAccountDialog(props: {
  organizations: OrganizationOption[];
}) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [role, setRole] = React.useState<"customer" | "admin">("customer");
  const [orgId, setOrgId] = React.useState<string>("__none__");

  const [createOrg, setCreateOrg] = React.useState(false);
  const [orgName, setOrgName] = React.useState("");
  const [orgCountry, setOrgCountry] = React.useState("");

  function resetForm() {
    setEmail("");
    setPassword("");
    setFullName("");
    setRole("customer");
    setOrgId("__none__");
    setCreateOrg(false);
    setOrgName("");
    setOrgCountry("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Create customer account</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>Create customer/admin account</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </div>

          <div className="space-y-2">
            <Label>Temporary password</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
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
        </div>

        <div className="rounded-xl border bg-muted/20 p-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={createOrg}
              onChange={(e) => setCreateOrg(e.target.checked)}
            />
            Create a new organization for this account
          </label>

          {createOrg ? (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Organization name</Label>
                <Input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Organization name"
                />
              </div>
              <div className="space-y-2">
                <Label>Country (optional)</Label>
                <Input
                  value={orgCountry}
                  onChange={(e) => setOrgCountry(e.target.value)}
                  placeholder="US"
                />
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <Label>Assign existing organization</Label>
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
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
              resetForm();
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const res = await createCustomerAccountAction({
                  email,
                  password,
                  full_name: fullName || null,
                  role,
                  org_id: createOrg ? null : orgId === "__none__" ? null : orgId,
                  create_org: createOrg,
                  org_name: createOrg ? orgName : null,
                  org_country: createOrg ? orgCountry || null : null,
                });
                if (res?.error) {
                  toast.error(res.error);
                  return;
                }
                toast.success("Account created.");
                setOpen(false);
                resetForm();
              });
            }}
          >
            {pending ? "Creating..." : "Create account"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

