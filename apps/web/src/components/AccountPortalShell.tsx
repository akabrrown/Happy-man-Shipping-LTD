"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  FileText,
  HelpCircle,
  LogOut,
  Package,
  Settings,
  Users,
  WifiOff,
} from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface PortalNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
}

const PORTAL_NAV: PortalNavItem[] = [
  { href: "/account/shipments", label: "Shipments", shortLabel: "Shipments", icon: Package },
  { href: "/account/quotes", label: "Quotes", shortLabel: "Quotes", icon: FileText },
  { href: "/account/invoices", label: "Invoices & Pay", shortLabel: "Invoices", icon: CreditCard },
  { href: "/account/recipients", label: "Ghana Recipients", shortLabel: "Recipients", icon: Users },
  { href: "/account/support", label: "Support Desk", shortLabel: "Support", icon: HelpCircle },
  { href: "/account/settings", label: "Account & Privacy", shortLabel: "Account", icon: Settings },
];

export function AccountPortalShell({
  customerName,
  customerEmail,
  children,
}: {
  customerName: string;
  customerEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);
  const [offline, setOffline] = React.useState(false);

  React.useEffect(() => {
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  function isItemActive(href: string) {
    if (href === "/account/invoices" && pathname.startsWith("/account/pay/")) {
      return true;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabase();
      await Promise.allSettled([
        supabase.auth.signOut(),
        fetch("/api/v1/account/logout", { method: "POST" }),
      ]);
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 md:px-6 py-8 pb-28 md:pb-12">
      {offline ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex items-center gap-3 rounded-[8px] border border-[#C9A24B] bg-[#FAF7F0] px-4 py-3 text-sm text-[#0E1A33]"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-[#B3141F]" aria-hidden="true" />
          <span>
            You appear to be offline. Viewing cached portal pages works, while changes and payments require a connection.
          </span>
        </div>
      ) : null}

      <div className="grid gap-8 md:grid-cols-12">
        {/* Desktop & Tablet Sidebar */}
        <aside className="hidden md:block md:col-span-4 lg:col-span-3">
          <div className="sticky top-24 rounded-[12px] border border-[#D8DCE6] bg-white p-4 shadow-[0_12px_32px_-20px_rgba(6,21,56,0.18)]">
            <div className="border-b border-[#EEF2F8] pb-3.5 mb-3">
              <p className="font-condensed text-[11px] tracking-wider uppercase text-[#56627A]">
                Customer Portal
              </p>
              <p className="mt-0.5 truncate font-semibold text-sm text-[#0A2463]" title={customerName}>
                {customerName}
              </p>
              {customerEmail ? (
                <p className="truncate text-xs text-[#56627A]" title={customerEmail}>
                  {customerEmail}
                </p>
              ) : null}
            </div>

            <nav aria-label="Customer portal navigation" className="space-y-1">
              {PORTAL_NAV.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[42px] items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-semibold transition-colors duration-200 ${
                      active
                        ? "bg-[#0A2463] text-white shadow-[0_6px_16px_-8px_rgba(10,36,99,0.55)]"
                        : "text-[#0E1A33] hover:bg-[#EEF2F8] hover:text-[#0A2463]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? "text-[#C9A24B]" : "text-[#0A2463]"}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-[#EEF2F8] pt-3">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex min-h-[40px] w-full items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-semibold text-[#B3141F] hover:bg-[#B3141F]/[0.06] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{signingOut ? "Signing out…" : "Sign out"}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 md:col-span-8 lg:col-span-9">
          {/* Mobile compact account bar with Sign Out */}
          <div className="mb-5 flex items-center justify-between gap-3 rounded-[10px] border border-[#D8DCE6] bg-white px-3.5 py-2.5 md:hidden">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0A2463]">{customerName}</p>
              {customerEmail ? (
                <p className="truncate text-[11px] text-[#56627A]">{customerEmail}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[6px] border border-[#D8DCE6] px-3 text-xs font-semibold text-[#B3141F] active:bg-[#EEF2F8]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>

          {children}
        </div>
      </div>

      {/* Mobile Portal Bottom Tab Bar (6 semantic tabs with >=44px height & safe-area padding) */}
      <nav
        aria-label="Mobile portal tabs"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-6 border-t border-[#D8DCE6] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {PORTAL_NAV.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[54px] flex-col items-center justify-center px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                active ? "text-[#B3141F]" : "text-[#56627A] hover:text-[#0A2463]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-[#B3141F]" : "text-[#0A2463]"}`}
                aria-hidden="true"
              />
              <span className="mt-1 truncate max-w-full">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
