"use client";

import * as React from "react";
import { toast } from "sonner";
import type { PlatformRow } from "@/lib/db/types";
import { upsertPlatformAction, deletePlatformAction } from "@/actions/admin/platforms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function PlatformEditor(props: { platform?: PlatformRow }) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const p = props.platform;
  const [name, setName] = React.useState(p?.name ?? "");
  const [category, setCategory] = React.useState<string>(p?.category ?? "SOCIAL");
  const [iconKey, setIconKey] = React.useState(p?.icon_key ?? "");
  const [isActive, setIsActive] = React.useState<boolean>(p?.is_active ?? true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={p ? "secondary" : "default"} size="sm">
          {p ? "Edit" : "Add platform"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{p ? "Edit platform" : "Add platform"}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SOCIAL">SOCIAL</SelectItem>
                <SelectItem value="SEARCH">SEARCH</SelectItem>
                <SelectItem value="HOSTING">HOSTING</SelectItem>
                <SelectItem value="APP_STORE">APP_STORE</SelectItem>
                <SelectItem value="WEBSITE">WEBSITE</SelectItem>
                <SelectItem value="OTHER">OTHER</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Icon key (optional)</Label>
            <Input value={iconKey} onChange={(e) => setIconKey(e.target.value)} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <div className="flex items-center gap-2">
              {p ? (
                <Button
                  variant="destructive"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const res = await deletePlatformAction({ id: p.id });
                      if (res?.error) toast.error(res.error);
                      else {
                        toast.success("Deleted.");
                        setOpen(false);
                      }
                    });
                  }}
                >
                  Delete
                </Button>
              ) : null}
              <Button
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await upsertPlatformAction({
                      id: p?.id,
                      name,
                      category,
                      icon_key: iconKey || null,
                      is_active: isActive,
                    });
                    if (res?.error) toast.error(res.error);
                    else {
                      toast.success("Saved.");
                      setOpen(false);
                    }
                  });
                }}
              >
                {pending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

