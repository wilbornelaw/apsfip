"use client";

import Link from "next/link";
import Image from "next/image";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { UserMenu } from "@/components/shell/user-menu";
import type { ProfileRole } from "@/lib/auth";

export function AppShell(props: {
  role: ProfileRole;
  fullName: string | null;
  children: React.ReactNode;
}) {
  const displayName = props.fullName?.trim() || "User";

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-0 md:grid-cols-[260px_1fr]">
        <aside className="border-b bg-background px-4 py-4 md:min-h-screen md:border-b-0 md:border-r md:px-5 md:py-6">
          <Link href={props.role === "admin" ? "/admin" : "/app"} className="block">
            <div className="flex items-center gap-2">
              <Image
                src="/faviconsfip2.png"
                alt="Shieldify IP logo"
                width={36}
                height={36}
                className="h-9 w-9 rounded-xl object-cover"
                priority
              />
              <div className="leading-tight">
                <div className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight">
                  Shieldify IP
                </div>
                <div className="text-xs text-muted-foreground">
                  {props.role === "admin" ? "Admin console" : "Customer portal"}
                </div>
              </div>
            </div>
          </Link>

          <div className="mt-6">
            <SidebarNav role={props.role} />
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
              <div className="text-sm text-muted-foreground">
                {props.role === "admin"
                  ? "Operations"
                  : "Takedown workflow dashboard"}
              </div>
              <UserMenu label={displayName} />
            </div>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-6 md:px-6">
            {props.children}
          </main>
        </div>
      </div>
    </div>
  );
}
