import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Button } from "@/components/ui/button";
import { getProfile, getUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getUser();
  const profile = user ? await getProfile() : null;
  if (user && !profile?.is_banned) {
    redirect(profile?.role === "admin" ? "/admin" : "/app");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(900px_500px_at_30%_10%,hsl(var(--accent))_0%,transparent_60%),radial-gradient(900px_500px_at_70%_0%,hsl(var(--primary))_0%,transparent_60%)]">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border bg-background/80 p-6 shadow-sm backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
                Log in
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                Use your email and password.
              </div>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/">Home</Link>
            </Button>
          </div>

          <div className="mt-6">
            {profile?.is_banned ? (
              <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                This account is currently banned. Contact an administrator.
              </div>
            ) : null}
            <LoginForm />
          </div>

          <div className="mt-6 text-xs text-muted-foreground">
            By using this portal you agree to use neutral, compliance-oriented
            workflows for managing alleged infringement reports.
          </div>
        </div>
      </div>
    </div>
  );
}
