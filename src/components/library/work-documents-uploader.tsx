"use client";

import * as React from "react";
import { UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CaseAttachment } from "@/lib/db/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function nowIso() {
  return new Date().toISOString();
}

export function WorkDocumentsUploader(props: {
  orgId: string;
  draftId: string;
  disabled?: boolean;
  onUploaded: (attachments: CaseAttachment[]) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);

  async function uploadAll() {
    if (!files.length) return;
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const uploaded: CaseAttachment[] = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^\w.\- ]+/g, "_");
        const path = `org/${props.orgId}/work-request/${props.draftId}/${Date.now()}_${safeName}`;

        const { error } = await supabase.storage.from("ap-evidence").upload(path, file, {
          upsert: false,
          contentType: file.type || "application/octet-stream",
        });
        if (error) throw error;

        uploaded.push({
          path,
          name: file.name,
          size: file.size,
          contentType: file.type || "application/octet-stream",
          uploadedAt: nowIso(),
        });
      }

      toast.success(`Uploaded ${uploaded.length} document(s).`);
      setFiles([]);
      props.onUploaded(uploaded);
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message: unknown }).message)
          : "Upload failed.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Copyrighted documents (optional)</div>
            <div className="text-xs text-muted-foreground">
              Upload proof documents (contracts, registration records, certificates, etc.).
            </div>
          </div>
          <Button
            type="button"
            onClick={uploadAll}
            disabled={props.disabled || busy || files.length === 0}
          >
            <UploadCloud className="mr-2 h-4 w-4" />
            {busy ? "Uploading..." : "Upload"}
          </Button>
        </div>

        <input
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.txt,.rtf,.odt"
          disabled={props.disabled || busy}
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
        />

        {files.length ? (
          <div className="space-y-2">
            {files.map((f) => (
              <div
                key={f.name + f.size}
                className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm"
              >
                <div className="min-w-0 truncate">{f.name}</div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setFiles((prev) => prev.filter((x) => x !== f))}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

