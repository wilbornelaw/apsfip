"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { createWorkAction } from "@/actions/works";
import { CreateWorkSchema } from "@/lib/validation/works";
import { normalizeUrls } from "@/lib/format";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FormSchema = z.object({
  title: CreateWorkSchema.shape.title,
  work_type: CreateWorkSchema.shape.work_type,
  author: z.string().max(200).optional().nullable(),
  release_date: z.string().optional().nullable(),
  ownership_basis: z.string().max(500).optional().nullable(),
  reference_urls_text: z.string().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

type Values = z.infer<typeof FormSchema>;

export function CreateWorkDialog() {
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const form = useForm<Values>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      title: "",
      work_type: "MOVIE_TV",
      author: "",
      release_date: "",
      ownership_basis: "",
      reference_urls_text: "",
      notes: "",
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add a work</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>Add a work</DialogTitle>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            startTransition(async () => {
              const reference_urls = values.reference_urls_text
                ? normalizeUrls(values.reference_urls_text)
                : [];
              const parsed = CreateWorkSchema.safeParse({
                title: values.title,
                work_type: values.work_type,
                author: values.author ?? null,
                release_date: values.release_date || null,
                ownership_basis: values.ownership_basis ?? null,
                reference_urls,
                notes: values.notes ?? null,
              });
              if (!parsed.success) {
                toast.error(parsed.error.issues[0]?.message ?? "Invalid input.");
                return;
              }

              const res = await createWorkAction(parsed.data);
              if (res?.error) {
                toast.error(res.error);
                return;
              }
              toast.success("Work added.");
              setOpen(false);
              form.reset();
            });
          })}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label>Title</Label>
              <Input {...form.register("title")} placeholder="Work title" />
              {form.formState.errors.title?.message ? (
                <div className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Work type</Label>
              <Select
                value={form.watch("work_type")}
                onValueChange={(v) =>
                  form.setValue("work_type", v as Values["work_type"])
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
              <Label>Author (optional)</Label>
              <Input {...form.register("author")} />
            </div>

            <div className="space-y-2">
              <Label>Release date (optional)</Label>
              <Input type="date" {...form.register("release_date")} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Ownership basis (optional)</Label>
              <Input
                {...form.register("ownership_basis")}
                placeholder='e.g. "Author/Producer/Exclusive licensee"'
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Reference URLs (optional)</Label>
              <Textarea
                rows={3}
                {...form.register("reference_urls_text")}
                placeholder={"https://example.com/official\nhttps://example.com/press-kit"}
              />
              <div className="text-xs text-muted-foreground">
                Paste one per line. These are reference links for the work (not reported URLs).
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Notes (optional)</Label>
              <Textarea rows={4} {...form.register("notes")} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
