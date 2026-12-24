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
  MessageSquare,
  Package,
  QrCode,
  Search,
  Settings,
  ShieldAlert,
  Ship,
  Truck,
  Users,
} from "lucide-react";
import type { AppRole } from "@hms/types";

interface NavGroup {
  title: string;
  items: Array<{ href: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: AppRole[] }>;
}

const ALL_STAFF: AppRole[] = ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse", "support", "finance"];

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { href: "/", label: "Home", icon: Home, roles: ALL_STAFF },
      { href: "/scan", label: "Scan & Intake", icon: QrCode, roles: ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse", "support"] },
      { href: "/shipments", label: "Shipments", icon: Package, roles: ALL_STAFF },
      { href: "/consignments", label: "Consignments", icon: Ship, roles: ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse", "support"] },
      { href: "/dispatch", label: "Dispatch", icon: Truck, roles: ["super_admin", "ops_manager", "gh_warehouse", "support"] },
    ],
  },
  {
    title: "Sales & Support",
    items: [
      { href: "/quotes", label: "Quotes", icon: FileText, roles: ["super_admin", "ops_manager", "support", "finance"] },
      { href: "/bookings", label: "Bookings", icon: ClipboardList, roles: ["super_admin", "ops_manager", "support", "uk_warehouse", "gh_warehouse"] },
      { href: "/tickets", label: "Tickets", icon: MessageSquare, roles: ["super_admin", "ops_manager", "support", "finance"] },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/invoices", label: "Invoices", icon: CreditCard, roles: ["super_admin", "ops_manager", "finance", "support"] },
      { href: "/payments", label: "Payments", icon: Box, roles: ["super_admin", "ops_manager", "finance"] },
      { href: "/refunds", label: "Refunds", icon: ShieldAlert, roles: ["super_admin", "ops_manager", "finance"] },
      { href: "/reports", label: "Reports", icon: BarChart3, roles: ["super_admin", "ops_manager", "finance", "support"] },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/content", label: "CMS Drafts", icon: FileText, roles: ["super_admin", "ops_manager", "support"] },
      { href: "/content/approvals", label: "Approvals", icon: CheckSquare, roles: ["super_admin", "ops_manager"] },
      { href: "/policies", label: "Policies", icon: FileText, roles: ["super_admin", "ops_manager", "support"] },
    ],
  },
  {
    title: "Admin",
    items: [
      { href: "/settings/users", label: "Users & Roles", icon: Users, roles: ["super_admin"] },
      { href: "/settings/system", label: "Settings", icon: Settings, roles: ["super_admin", "ops_manager"] },
      { href: "/audit", label: "Audit Log", icon: ShieldAlert, roles: ["super_admin", "ops_manager"] },
      { href: "/system/backups", label: "Backups", icon: DatabaseBackup, roles: ["super_admin", "ops_manager"] },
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

  return (
    <div className="min-h-screen flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Desktop Midnight Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#061538] text-white p-4 shrink-0">
        <div className="border-b border-[#0A2463] pb-4">
          <div className="inline-flex items-center rounded-[0.65rem] bg-white px-2.5 py-1.5">
            <img
              src="/logo.webp"
              alt="Happy Men Shipping Ltd."
              width={560}
              height={280}
              decoding="async"
              className="h-9 w-auto object-contain"
            />
          </div>
          <p className="mt-2.5 text-[11px] text-[#C9A24B] font-condensed truncate">{staffName}</p>
        </div>

        <nav aria-label="Staff navigation" className="mt-4 flex-1 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => {
            const visible = group.items.filter((it) => it.roles.some((r) => roles.includes(r)));
            if (visible.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="px-2 text-[11px] font-condensed text-[#C9A24B]">{group.title}</p>
                <ul className="mt-1.5 space-y-0.5">
                  {visible.map((it) => {
                    const Icon = it.icon;
                    const active = pathname === it.href;
                    return (
                      <li key={it.href}>
                        <Link
                          href={it.href}
                          className={`flex items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-sm font-medium ${
                            active
                              ? "bg-[#0A2463] text-white"
                              : "text-[#D8DCE6] hover:bg-[#0A2463]/60 hover:text-white"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{it.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#D8DCE6] bg-white px-4 py-2.5 flex items-center justify-between gap-4">
          <form onSubmit={handleCommand} className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#56627A] absolute left-3 top-3" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="Jump to tracking #, customer name, or phone (Ctrl+K)"
              className="w-full min-h-[40px] rounded-[6px] border border-[#D8DCE6] bg-[#FAF7F0] pl-9 pr-3 text-sm"
            />
          </form>
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-[#0A2463]">{staffName}</p>
            <p className="text-[11px] font-condensed text-[#56627A]">{roles.join(" · ")}</p>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Staff Bottom Bar with raised Scan button */}
      <nav
        aria-label="Mobile staff navigation"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-[#D8DCE6] bg-white lg:hidden"
      >
        <Link href="/shipments" className="flex flex-col items-center justify-center py-2 text-[11px] font-semibold text-[#0A2463]">
          <Package className="h-5 w-5" />
          <span>Shipments</span>
        </Link>
        <Link href="/quotes" className="flex flex-col items-center justify-center py-2 text-[11px] font-semibold text-[#0A2463]">
          <FileText className="h-5 w-5" />
          <span>Quotes</span>
        </Link>
        <Link href="/scan" className="flex flex-col items-center justify-center -mt-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B3141F] text-white shadow-md">
            <QrCode className="h-6 w-6" />
          </span>
          <span className="text-[11px] font-semibold text-[#B3141F] mt-0.5">Scan</span>
        </Link>
        <Link href="/dispatch" className="flex flex-col items-center justify-center py-2 text-[11px] font-semibold text-[#0A2463]">
          <Truck className="h-5 w-5" />
          <span>Dispatch</span>
        </Link>
        <Link href="/" className="flex flex-col items-center justify-center py-2 text-[11px] font-semibold text-[#0A2463]">
          <Home className="h-5 w-5" />
          <span>More</span>
        </Link>
      </nav>
    </div>
  );
}
