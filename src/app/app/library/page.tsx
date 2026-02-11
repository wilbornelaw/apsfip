import { requireProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { WorkRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreateWorkDialog } from "@/components/library/create-work-dialog";

export default async function LibraryPage() {
  const profile = await requireProfile();
  if (!profile.org_id) {
    return (
      <div className="rounded-2xl border bg-background p-6 text-sm text-muted-foreground">
        Your user is not assigned to an organization. Ask an admin to set your `profiles.org_id`.
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("works")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as WorkRow[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Reference Library
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain a catalog of copyrighted works to reference in cases.
          </p>
        </div>
        <CreateWorkDialog />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Works</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-xl border bg-muted/20 p-6 text-sm text-muted-foreground">
              No works yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Release</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.title}</TableCell>
                    <TableCell>{w.work_type}</TableCell>
                    <TableCell className="text-muted-foreground">{w.author ?? "-"}</TableCell>
                    <TableCell className="text-muted-foreground">{w.release_date ?? "-"}</TableCell>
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

