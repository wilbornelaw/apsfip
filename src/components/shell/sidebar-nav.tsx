"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Library,
  FileText,
  BarChart3,
  HelpCircle,
  ShieldAlert,
  Layers,
  Building2,
  ScrollText,
  Settings,
  ClipboardCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/lib/auth";

type NavItem = { href: string; label: string; icon: React.ReactNode };

const customerNav: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/app/cases", label: "Cases", icon: <ShieldAlert className="h-4 w-4" /> },
  { href: "/app/library", label: "Reference Library", icon: <Library className="h-4 w-4" /> },
  { href: "/app/templates", label: "Templates", icon: <FileText className="h-4 w-4" /> },
  { href: "/app/insights", label: "Insights", icon: <BarChart3 className="h-4 w-4" /> },
  { href: "/help", label: "Help", icon: <HelpCircle className="h-4 w-4" /> },
];

const adminNav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/admin/cases", label: "Cases", icon: <ShieldAlert className="h-4 w-4" /> },
  { href: "/admin/platforms", label: "Platforms", icon: <Layers className="h-4 w-4" /> },
  { href: "/admin/library-approvals", label: "Library Approvals", icon: <ClipboardCheck className="h-4 w-4" /> },
  { href: "/admin/organizations", label: "Organizations", icon: <Building2 className="h-4 w-4" /> },
  { href: "/admin/templates", label: "Templates", icon: <FileText className="h-4 w-4" /> },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: <ScrollText className="h-4 w-4" /> },
  { href: "/admin/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];

export function SidebarNav({ role }: { role: ProfileRole }) {
  const pathname = usePathname();
  const items = role === "admin" ? adminNav : customerNav;

  return (
    <nav className="space-y-1">
      {items.map((it) => {
        const active = pathname === it.href || pathname.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
              active
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            {it.icon}
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
