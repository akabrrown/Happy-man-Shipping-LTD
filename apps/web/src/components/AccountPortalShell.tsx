"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CreditCard,
  FileText,
  Globe2,
  HelpCircle,
  LogOut,
  Package,
  Settings,
  Users,
  WifiOff,
} from "lucide-react";
import type { CustomerRegion } from "@hms/types";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface PortalNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{
    className?: string;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
}

const PORTAL_NAV: PortalNavItem[] = [
  { href: "/account/shipments", label: "Shipments", shortLabel: "Shipments", icon: Package },
  { href: "/account/quotes", label: "Quotes", shortLabel: "Quotes", icon: FileText },
  { href: "/account/invoices", label: "Invoices & Pay", shortLabel: "Pay", icon: CreditCard },
  { href: "/account/recipients", label: "Ghana Recipients", shortLabel: "Recipients", icon: Users },
  { href: "/account/support", label: "Support", shortLabel: "Support", icon: HelpCircle },
  { href: "/account/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
];

export function AccountPortalShell({
  customerName,
  customerEmail,
  region,
  children,
}: {
  customerName: string;
  customerEmail: string;
  region: CustomerRegion;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);
  const [offline, setOffline] = React.useState(false);

  const initials = React.useMemo(() => {
    const parts = customerName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
    return (parts[0]?.slice(0, 2) || "HM").toUpperCase();
  }, [customerName]);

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
    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 py-6 sm:py-10 pb-28 md:pb-16">
      {offline ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex items-center gap-3 rounded-[10px] border border-[#E5D3A1] bg-[#FBF6E8] px-4 py-3 text-sm text-[#0E1A33]"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-[#9F2F2D]" aria-hidden="true" />
          <span>
            You are offline. Cached portal pages stay readable; updates and payments need a connection.
          </span>
        </div>
      ) : null}

      <div className="grid gap-8 md:grid-cols-12 items-start">
        {/* Desktop & Tablet Quiet Workspace Sidebar */}
        <aside className="hidden md:block md:col-span-4 lg:col-span-3">
          <div className="sticky top-24 rounded-[12px] border border-[#E4E7EE] bg-white">
            {/* Account Identity Header */}
            <div className="border-b border-[#EEF1F6] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] font-display text-sm font-semibold text-[#0A2463]">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0E1A33]" title={customerName}>
                    {customerName}
                  </p>
                  {customerEmail ? (
                    <p className="truncate text-xs text-[#56627A]" title={customerEmail}>
                      {customerEmail}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F7FB] px-2.5 py-0.5 font-medium text-[#0A2463]">
                  <Globe2 className="h-3 w-3 text-[#56627A]" aria-hidden="true" />
                  <span>{region === "GH" ? "Ghana · GHS" : "UK · GBP"}</span>
                </span>
                <Link
                  href="/account/settings"
                  className="font-medium text-[#56627A] hover:text-[#0A2463] transition-colors"
                >
                  Switch
                </Link>
              </div>
            </div>

            {/* Primary Navigation */}
            <nav aria-label="Customer portal navigation" className="p-2 space-y-0.5">
              {PORTAL_NAV.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[40px] items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-[#EEF2F8] font-semibold text-[#0A2463]"
                        : "font-medium text-[#4A5568] hover:bg-[#F7F9FC] hover:text-[#0A2463]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#0A2463]" : "text-[#7A869A]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Footer Actions */}
            <div className="border-t border-[#EEF1F6] p-3 space-y-1.5">
              <Link
                href="/quote"
                className="flex min-h-[40px] w-full items-center justify-between rounded-[8px] bg-[#0A2463] px-3.5 text-xs font-semibold text-white hover:bg-[#061538] active:scale-[0.98] transition-[background-color,transform]"
              >
                <span>{region === "GH" ? "Shop UK & Ship" : "Request a quote"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-[8px] px-3 text-xs font-medium text-[#56627A] hover:bg-[#FDEBEC] hover:text-[#9F2F2D] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{signingOut ? "Signing out…" : "Sign out"}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="min-w-0 md:col-span-8 lg:col-span-9">
          {/* Mobile Compact Account Header */}
          <div className="mb-6 flex items-center justify-between gap-3 rounded-[12px] border border-[#E4E7EE] bg-white px-4 py-3 md:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] font-display text-xs font-semibold text-[#0A2463]">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-[#0E1A33]">
                    {customerName}
                  </p>
                  <span className="shrink-0 rounded-full bg-[#EEF2F8] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0A2463]">
                    {region === "GH" ? "GH" : "UK"}
                  </span>
                </div>
                {customerEmail ? (
                  <p className="truncate text-xs text-[#56627A]">{customerEmail}</p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[#E4E7EE] px-3 text-xs font-medium text-[#56627A] hover:text-[#9F2F2D] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? "…" : "Exit"}</span>
            </button>
          </div>

          {children}
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile portal tabs"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-6 border-t border-[#E4E7EE] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {PORTAL_NAV.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-[10px] font-medium transition-colors ${
                active ? "text-[#0A2463] font-semibold" : "text-[#64748B]"
              }`}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[#0A2463]"
                />
              ) : null}
              <Icon
                className={`h-4 w-4 ${active ? "text-[#0A2463]" : "text-[#7A869A]"}`}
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
