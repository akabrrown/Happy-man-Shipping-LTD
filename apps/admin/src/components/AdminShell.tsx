"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Box,
  CheckSquare,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  FileText,
  Home,
  LogOut,
  MessageSquare,
  Navigation,
  Package,
  Plus,
  QrCode,
  Search,
  Settings,
  ShieldAlert,
  Ship,
  Truck,
  Users,
} from "lucide-react";
import type { AppRole } from "@hms/types";
import { ThemeToggle } from "./ThemeToggle";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface NavGroup {
  title: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: AppRole[];
  }>;
}

const ALL_STAFF: AppRole[] = [
  "super_admin",
  "ops_manager",
  "uk_warehouse",
  "gh_warehouse",
  "rider",
  "support",
  "finance",
];

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { href: "/", label: "Home", icon: Home, roles: ALL_STAFF },
      {
        href: "/my-deliveries",
        label: "My Deliveries",
        icon: Navigation,
        roles: ["rider", "gh_warehouse", "ops_manager", "super_admin"],
      },
      {
        href: "/scan",
        label: "Scan & Intake",
        icon: QrCode,
        roles: ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse", "support"],
      },
      { href: "/shipments", label: "Shipments", icon: Package, roles: ALL_STAFF },
      {
        href: "/consignments",
        label: "Consignments",
        icon: Ship,
        roles: ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse", "support"],
      },
      {
        href: "/dispatch",
        label: "Dispatch",
        icon: Truck,
        roles: ["super_admin", "ops_manager", "gh_warehouse", "support"],
      },
    ],
  },
  {
    title: "Sales & Support",
    items: [
      {
        href: "/quotes",
        label: "Quotes",
        icon: FileText,
        roles: ["super_admin", "ops_manager", "support", "finance"],
      },
      {
        href: "/bookings",
        label: "Bookings",
        icon: ClipboardList,
        roles: ["super_admin", "ops_manager", "support", "uk_warehouse", "gh_warehouse"],
      },
      {
        href: "/tickets",
        label: "Tickets",
        icon: MessageSquare,
        roles: ["super_admin", "ops_manager", "support", "finance"],
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        href: "/invoices",
        label: "Invoices",
        icon: CreditCard,
        roles: ["super_admin", "ops_manager", "finance", "support"],
      },
      {
        href: "/payments",
        label: "Payments",
        icon: Box,
        roles: ["super_admin", "ops_manager", "finance"],
      },
      {
        href: "/refunds",
        label: "Refunds",
        icon: ShieldAlert,
        roles: ["super_admin", "ops_manager", "finance"],
      },
      {
        href: "/reports",
        label: "Reports",
        icon: BarChart3,
        roles: ["super_admin", "ops_manager", "finance", "support"],
      },
    ],
  },
  {
    title: "Content",
    items: [
      {
        href: "/content",
        label: "CMS Drafts",
        icon: FileText,
        roles: ["super_admin", "ops_manager", "support"],
      },
      {
        href: "/content/approvals",
        label: "Approvals",
        icon: CheckSquare,
        roles: ["super_admin", "ops_manager"],
      },
      {
        href: "/policies",
        label: "Policies",
        icon: FileText,
        roles: ["super_admin", "ops_manager", "support"],
      },
    ],
  },
  {
    title: "Admin",
    items: [
      { href: "/settings/users", label: "Users & Roles", icon: Users, roles: ["super_admin"] },
      {
        href: "/settings/system",
        label: "Settings",
        icon: Settings,
        roles: ["super_admin", "ops_manager"],
      },
      {
        href: "/audit",
        label: "Audit Log",
        icon: ShieldAlert,
        roles: ["super_admin", "ops_manager"],
      },
      {
        href: "/system/backups",
        label: "Backups",
        icon: DatabaseBackup,
        roles: ["super_admin", "ops_manager"],
      },
    ],
  },
];

export function AdminShell({
  staffName,
  roles,
  children,
}: {
  staffName: string;
  roles: AppRole[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [cmd, setCmd] = React.useState("");
  const [signingOut, setSigningOut] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleCommand(e: React.FormEvent) {
    e.preventDefault();
    const q = cmd.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("HMS-")) {
      router.push(`/shipments?q=${encodeURIComponent(q.toUpperCase())}`);
    } else {
      router.push(`/shipments?q=${encodeURIComponent(q)}`);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabase();
      await supabase.auth.signOut();
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const canIntake = roles.some((r) =>
    ["super_admin", "ops_manager", "uk_warehouse", "support"].includes(r)
  );
  const isRiderOnly = roles.length > 0 && roles.every((r) => r === "rider");

  const initials = React.useMemo(() => {
    const parts = staffName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
    return (parts[0]?.slice(0, 2) || "HM").toUpperCase();
  }, [staffName]);

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF7F0] pb-20 lg:pb-0">
      {/* Desktop Quiet Editorial Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-[#E4E7EE] bg-white shrink-0">
        <div className="border-b border-[#EEF1F6] px-5 py-4">
          <Link
            href="/"
            className="hms-logo-surface inline-flex items-center overflow-hidden rounded-lg bg-white px-2 py-1"
          >
            <img
              src="/logo.webp"
              alt="Happy Men Shipping Ltd."
              width={560}
              height={280}
              decoding="async"
              className="block h-8 w-auto object-contain"
            />
          </Link>
        </div>

        <nav
          aria-label="Staff navigation"
          className="hms-no-scrollbar flex-1 overflow-y-auto overscroll-contain px-3 py-3.5 space-y-4"
        >
          {NAV_GROUPS.map((group, groupIdx) => {
            const visible = group.items.filter((it) => it.roles.some((r) => roles.includes(r)));
            if (visible.length === 0) return null;
            return (
              <div
                key={group.title}
                className={groupIdx > 0 ? "border-t border-[#F0F2F7] pt-3.5" : ""}
              >
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A94A6]">
                  {group.title}
                </p>
                <ul className="mt-1 space-y-0.5">
                  {visible.map((it) => {
                    const Icon = it.icon;
                    const active = isNavActive(it.href);
                    return (
                      <li key={it.href}>
                        <Link
                          href={it.href}
                          aria-current={active ? "page" : undefined}
                          className={`group flex min-h-[34px] items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors ${
                            active
                              ? "bg-[#EEF2F8] font-semibold text-[#0A2463]"
                              : "font-medium text-[#4A5568] hover:bg-[#F7F9FC] hover:text-[#0A2463]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-colors ${
                                active
                                  ? "text-[#0A2463]"
                                  : "text-[#7A869A] group-hover:text-[#0A2463]"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{it.label}</span>
                          </span>
                          {active ? (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B3141F]"
                            />
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-[#EEF1F6] p-3 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] font-display text-xs font-semibold text-[#0A2463]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0E1A33]">{staffName}</p>
              <p className="truncate text-[11px] text-[#56627A]">{roles[0] ?? "staff"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-[36px] w-full items-center gap-2 rounded-[8px] px-3 text-xs font-medium text-[#56627A] hover:bg-[#FDEBEC] hover:text-[#9F2F2D] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{signingOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#E4E7EE] bg-white px-4 py-2.5 flex items-center justify-between gap-3">
          <form noValidate onSubmit={handleCommand} className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#56627A] absolute left-3 top-3" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="Jump to tracking #, customer name, or phone (Ctrl+K)"
              className="w-full min-h-[40px] rounded-[8px] border border-[#E4E7EE] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#0E1A33] focus:border-[#0A2463] focus:bg-white transition-colors"
            />
          </form>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {canIntake ? (
              <Link
                href="/intake/new"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-3.5 text-xs font-semibold text-white hover:bg-[#8E0E17] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log UK intake</span>
              </Link>
            ) : null}

            <div className="text-right hidden sm:block lg:hidden">
              <p className="text-xs font-semibold text-[#0A2463]">{staffName}</p>
              <p className="text-[11px] font-condensed text-[#56627A]">{roles.join(" · ")}</p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="lg:hidden inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[#E4E7EE] px-2.5 text-xs font-medium text-[#56627A] hover:text-[#9F2F2D] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Staff Bottom Bar */}
      {isRiderOnly ? (
        <nav
          aria-label="Mobile rider navigation"
          className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 border-t border-[#E4E7EE] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <Link
            href="/"
            aria-current={isNavActive("/") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2.5 text-[11px] transition-colors ${
              isNavActive("/") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/my-deliveries"
            aria-current={isNavActive("/my-deliveries") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2.5 text-[11px] transition-colors ${
              isNavActive("/my-deliveries")
                ? "font-semibold text-[#B3141F]"
                : "font-medium text-[#64748B]"
            }`}
          >
            <Navigation className="h-5 w-5" aria-hidden="true" />
            <span>My Deliveries</span>
          </Link>
          <Link
            href="/shipments"
            aria-current={isNavActive("/shipments") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2.5 text-[11px] transition-colors ${
              isNavActive("/shipments") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <Package className="h-5 w-5" aria-hidden="true" />
            <span>Shipments</span>
          </Link>
        </nav>
      ) : (
        <nav
          aria-label="Mobile staff navigation"
          className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-[#E4E7EE] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <Link
            href="/shipments"
            aria-current={isNavActive("/shipments") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2 text-[11px] transition-colors ${
              isNavActive("/shipments") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <Package className="h-5 w-5" aria-hidden="true" />
            <span>Shipments</span>
          </Link>
          <Link
            href="/quotes"
            aria-current={isNavActive("/quotes") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2 text-[11px] transition-colors ${
              isNavActive("/quotes") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <FileText className="h-5 w-5" aria-hidden="true" />
            <span>Quotes</span>
          </Link>
          <Link href="/scan" className="flex flex-col items-center justify-center -mt-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B3141F] text-white shadow-sm">
              <QrCode className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-semibold text-[#B3141F] mt-0.5">Scan</span>
          </Link>
          <Link
            href="/dispatch"
            aria-current={isNavActive("/dispatch") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2 text-[11px] transition-colors ${
              isNavActive("/dispatch") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <Truck className="h-5 w-5" aria-hidden="true" />
            <span>Dispatch</span>
          </Link>
          <Link
            href="/"
            aria-current={isNavActive("/") ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-2 text-[11px] transition-colors ${
              isNavActive("/") ? "font-semibold text-[#0A2463]" : "font-medium text-[#64748B]"
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
