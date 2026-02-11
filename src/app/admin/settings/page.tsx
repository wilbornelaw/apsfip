import { requireAdmin } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminSettingsPage() {
  await requireAdmin();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This page is intentionally minimal. Most configuration is managed via
          Supabase and environment variables.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Environment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div>
            NEXT_PUBLIC_SUPABASE_URL:{" "}
            {process.env.NEXT_PUBLIC_SUPABASE_URL ? "set" : "missing"}
          </div>
          <div>
            NEXT_PUBLIC_SUPABASE_ANON_KEY:{" "}
            {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "set" : "missing"}
          </div>
          <div>
            SUPABASE_SERVICE_ROLE_KEY:{" "}
            {process.env.SUPABASE_SERVICE_ROLE_KEY ? "set" : "missing"}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

