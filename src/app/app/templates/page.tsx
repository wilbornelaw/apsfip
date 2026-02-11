import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NoticeTemplateRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function TemplatesPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("notice_templates")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false });

  const rows = (data ?? []) as NoticeTemplateRow[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Notice templates
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Templates are managed by admins and are read-only in the customer portal.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active templates</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No templates available.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Subject</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell>{t.channel}</TableCell>
                    <TableCell className="text-muted-foreground">{t.subject ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

