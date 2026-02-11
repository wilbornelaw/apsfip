import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(900px_500px_at_25%_10%,hsl(var(--accent))_0%,transparent_60%),radial-gradient(900px_500px_at_75%_0%,hsl(var(--primary))_0%,transparent_60%)]">
      <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border bg-background/80 p-6 shadow-sm backdrop-blur">
          <div className="mb-6">
            <div className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
              Shieldify IP Anti-Piracy Portal
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              Alleged infringement workflow portal
            </div>
          </div>

          <LoginForm />

          <Button asChild variant="secondary" className="mt-3 w-full">
            <Link href="/help">Help</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
