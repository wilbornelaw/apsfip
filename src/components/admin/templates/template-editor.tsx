"use client";

import * as React from "react";
import { toast } from "sonner";
import type { NoticeTemplateRow } from "@/lib/db/types";
import { upsertTemplateAction, deleteTemplateAction } from "@/actions/admin/templates";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const VAR_HELP = `Available variables:
{{case_number}}, {{status}}, {{case_type}}, {{platform_name}}, {{platform_category}},
{{claimant_name}}, {{claimant_email}}, {{claimant_company}}, {{jurisdiction}},
{{description}}, {{reported_urls}} (bulleted list), {{reported_urls_inline}}`;

export function TemplateEditor(props: { template?: NoticeTemplateRow }) {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const t = props.template;
  const [name, setName] = React.useState(t?.name ?? "");
  const [channel, setChannel] = React.useState<string>(t?.channel ?? "EMAIL");
  const [subject, setSubject] = React.useState(t?.subject ?? "");
  const [body, setBody] = React.useState(t?.body ?? "");
  const [isActive, setIsActive] = React.useState<boolean>(t?.is_active ?? true);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={t ? "secondary" : "default"} size="sm">
          {t ? "Edit" : "Add template"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[860px]">
        <DialogHeader>
          <DialogTitle>{t ? "Edit template" : "Add template"}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Channel</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMAIL">EMAIL</SelectItem>
                  <SelectItem value="WEBFORM">WEBFORM</SelectItem>
                  <SelectItem value="DMCA_GENERIC">DMCA_GENERIC</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Subject (optional)</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Body</Label>
            <Textarea rows={14} value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="whitespace-pre-wrap rounded-xl border bg-muted/20 p-3 text-xs text-muted-foreground">
              {VAR_HELP}
            </div>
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
              {t ? (
                <Button
                  variant="destructive"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const res = await deleteTemplateAction({ id: t.id });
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
                    const res = await upsertTemplateAction({
                      id: t?.id,
                      name,
                      channel,
                      subject: subject || null,
                      body,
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

