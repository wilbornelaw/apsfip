"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import type { PlatformRow, WorkRow, CaseAttachment } from "@/lib/db/types";
import { normalizeUrls } from "@/lib/format";
import { CreateCaseSchema } from "@/lib/validation/cases";
import { createCaseAction, updateCaseAttachmentsAction } from "@/actions/cases";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlatformSelect } from "@/components/cases/platform-select";
import { WorkMultiSelect } from "@/components/cases/work-multi-select";
import { EvidenceUploader } from "@/components/cases/evidence-uploader";

const FormSchema = z.object({
  case_type: CreateCaseSchema.shape.case_type,
  platform_id: z.string().uuid().nullable(),
  work_ids: z.array(z.string().uuid()),
  reported_urls_text: z.string().min(1, "Enter at least 1 URL."),
  description: z.string().min(1, "Description is required.").max(5000),
  claimant_name: z.string().min(1, "Name is required.").max(200),
  claimant_email: z.string().email("Enter a valid email."),
  claimant_company: z.string().max(200).optional().nullable(),
  jurisdiction: z.string().max(120).optional().nullable(),
});

type Values = z.infer<typeof FormSchema>;

export function CreateCaseForm(props: {
  orgId: string;
  platforms: PlatformRow[];
  works: WorkRow[];
}) {
  const router = useRouter();
  const [isCreating, startTransition] = React.useTransition();
  const [createdCaseId, setCreatedCaseId] = React.useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = React.useState<CaseAttachment[]>([]);

  const form = useForm<Values>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      case_type: "MOVIE_TV",
      platform_id: null,
      work_ids: [],
      reported_urls_text: "",
      description: "",
      claimant_name: "",
      claimant_email: "",
      claimant_company: "",
      jurisdiction: "",
    },
  });

  const canUpload = Boolean(createdCaseId);

  function onUploaded(newAttachments: CaseAttachment[]) {
    setPendingAttachments((prev) => [...prev, ...newAttachments]);
  }

  async function saveAttachments(caseId: string, attachments: CaseAttachment[]) {
    if (!attachments.length) return { ok: true as const };
    const res = await updateCaseAttachmentsAction({ case_id: caseId, attachments });
    if (res?.error) return { ok: false as const, error: res.error };
    return { ok: true as const };
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create a case</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-6"
            onSubmit={form.handleSubmit((values) => {
              startTransition(async () => {
                if (!values.platform_id) {
                  toast.error("Select a platform.");
                  return;
                }
                const reported_urls = normalizeUrls(values.reported_urls_text);
                const parsed = CreateCaseSchema.safeParse({
                  case_type: values.case_type,
                  platform_id: values.platform_id,
                  work_ids: values.work_ids,
                  reported_urls,
                  description: values.description,
                  claimant_name: values.claimant_name,
                  claimant_email: values.claimant_email,
                  claimant_company: values.claimant_company ?? null,
                  jurisdiction: values.jurisdiction ?? null,
                });
                if (!parsed.success) {
                  toast.error(parsed.error.issues[0]?.message ?? "Invalid input.");
                  return;
                }

                const res = await createCaseAction(parsed.data);
                if (res?.error) {
                  toast.error(res.error);
                  return;
                }
                const caseId = res.case_id as string;
                setCreatedCaseId(caseId);
                toast.success("Case created (submitted).");
              });
            })}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Case type</Label>
                <Select
                  value={form.watch("case_type")}
                  onValueChange={(v) =>
                    form.setValue("case_type", v as Values["case_type"])
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MOVIE_TV">Movie / TV</SelectItem>
                    <SelectItem value="MUSIC_AUDIO">Music / Audio</SelectItem>
                    <SelectItem value="SOFTWARE_GAME">Software / Game</SelectItem>
                    <SelectItem value="IMAGE_PHOTO">Image / Photo</SelectItem>
                    <SelectItem value="ARTICLE_TEXT">Article / Text</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Platform</Label>
                <PlatformSelect
                  platforms={props.platforms}
                  value={form.watch("platform_id")}
                  onChange={(id) => form.setValue("platform_id", id)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Work(s) referenced</Label>
              <WorkMultiSelect
                works={props.works}
                value={form.watch("work_ids")}
                onChange={(v) => form.setValue("work_ids", v)}
              />
              <div className="text-xs text-muted-foreground">
                Optional. Add works first in Reference Library.
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reported URLs</Label>
              <Textarea
                rows={4}
                placeholder={"https://example.com/page\nhttps://example.com/other"}
                {...form.register("reported_urls_text")}
              />
              {form.formState.errors.reported_urls_text?.message ? (
                <div className="text-xs text-destructive">
                  {form.formState.errors.reported_urls_text.message}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground">
                  Paste one per line. These are reported URLs associated with alleged infringement.
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                rows={5}
                placeholder="Summarize the alleged infringement and context."
                {...form.register("description")}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Claimant name</Label>
                <Input {...form.register("claimant_name")} />
              </div>
              <div className="space-y-2">
                <Label>Claimant email</Label>
                <Input type="email" {...form.register("claimant_email")} />
              </div>
              <div className="space-y-2">
                <Label>Company (optional)</Label>
                <Input {...form.register("claimant_company")} />
              </div>
              <div className="space-y-2">
                <Label>Jurisdiction (optional)</Label>
                <Input placeholder="e.g. United States" {...form.register("jurisdiction")} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                After creation, the case is submitted and will await admin review.
              </div>
              <Button type="submit" disabled={isCreating || Boolean(createdCaseId)}>
                {createdCaseId ? "Created" : isCreating ? "Creating..." : "Create case"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <EvidenceUploader
        orgId={props.orgId}
        caseId={createdCaseId ?? "00000000-0000-0000-0000-000000000000"}
        disabled={!canUpload}
        onUploaded={onUploaded}
      />

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!createdCaseId}
          onClick={() => createdCaseId && router.push(`/app/cases/${createdCaseId}`)}
        >
          View case
        </Button>
        <Button
          type="button"
          disabled={!createdCaseId}
          onClick={() => {
            startTransition(async () => {
              if (!createdCaseId) return;
              const res = await saveAttachments(createdCaseId, pendingAttachments);
              if (!res.ok) {
                toast.error(res.error ?? "Failed to save attachments.");
                return;
              }
              toast.success("Attachments saved.");
              router.push(`/app/cases/${createdCaseId}`);
            });
          }}
        >
          Save attachments and continue
        </Button>
      </div>
    </div>
  );
}
