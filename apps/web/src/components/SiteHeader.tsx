"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Menu,
  MessageCircle,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { inferCustomerRegion, type CustomerRegion } from "@hms/types";
import { ThemeToggle } from "./ThemeToggle";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface HeaderAccount {
  firstName: string;
  region: CustomerRegion;
}

function useHeaderAccount(): HeaderAccount | null {
  const [account, setAccount] = React.useState<HeaderAccount | null>(null);

  React.useEffect(() => {
    let supabase: ReturnType<typeof createBrowserSupabase>;
    try {
      supabase = createBrowserSupabase();
    } catch {
      return;
    }

    const toAccount = (
      user:
        | {
            email?: string | null;
            phone?: string | null;
            user_metadata?: Record<string, unknown>;
          }
        | null
        | undefined
    ): HeaderAccount | null => {
      if (!user) return null;
      const fullName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.trim()
          : "";
      const firstName =
        fullName.split(/\s+/)[0] || user.email?.split("@")[0] || "Account";
      const explicitRegion =
        typeof user.user_metadata?.preferred_region === "string"
          ? user.user_metadata.preferred_region
          : null;
      const phone =
        (typeof user.user_metadata?.phone === "string" &&
          user.user_metadata.phone) ||
        user.phone ||
        null;
      const region = inferCustomerRegion(phone, explicitRegion);
      return { firstName, region };
    };

    // getSession reads the local auth cookie only; no network request on public pages.
    supabase.auth
      .getSession()
      .then(({ data }) => setAccount(toAccount(data.session?.user)))
      .catch(() => setAccount(null));

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setAccount(toAccount(session?.user));
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  return account;
}

interface NavLinkItem {
  href: string;
  label: string;
  desc: string;
}

const SHIPPING_LINKS: NavLinkItem[] = [
  { href: "/how-it-works", label: "How it works", desc: "6-step UK to Ghana journey" },
  { href: "/rates", label: "Rates", desc: "How pricing works & exclusions" },
  { href: "/gallery", label: "Gallery & departures", desc: "Weekly schedule & updates" },
];

const COMPANY_LINKS: NavLinkItem[] = [
  { href: "/about", label: "About us", desc: "Mission, vision & four values" },
  { href: "/testimonials", label: "Reviews", desc: "Approved customer feedback" },
  { href: "/faqs", label: "FAQs", desc: "Packaging, customs & payments" },
];

const MAIN_MOBILE_LINKS: NavLinkItem[] = [
  { href: "/", label: "Home", desc: "Overview & departures" },
  { href: "/services", label: "Services", desc: "Air, sea & collection" },
  { href: "/contact", label: "Contact", desc: "UK & Ghana branches" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<"shipping" | "company" | null>(null);
  const [scrolled, setScrolled] = React.useState(false);
  const [isScrolling, setIsScrolling] = React.useState(false);
  const [trackingInput, setTrackingInput] = React.useState("");
  const account = useHeaderAccount();
  const accountHref = account ? "/account/shipments" : "/login";
  const accountLabel = account ? "My account" : "Sign in";
  const mobileWhatsappHref =
    account?.region === "GH"
      ? "https://wa.me/233556121881?text=Hello%20Happy%20Men%20Shipping%20Ghana%2C%20I%20would%20like%20help%20with%20a%20shipment."
      : "https://wa.me/447414463551?text=Hello%20Happy%20Men%20Shipping%2C%20I%20would%20like%20help%20with%20a%20shipment.";
  const navRef = React.useRef<HTMLElement>(null);
  const menuTriggerRef = React.useRef<HTMLButtonElement>(null);
  const scrollIdleTimerRef = React.useRef<number | null>(null);

  const closeMobileMenu = React.useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setMenuOpen(false);
    window.requestAnimationFrame(() => {
      menuTriggerRef.current?.focus();
    });
  }, []);

  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const next = y > 18;
      setScrolled((prev) => (prev === next ? prev : next));

      // On small screens, hide header while actively scrolling past the top, show once stopped
      if (y > 24) {
        setIsScrolling(true);
        if (scrollIdleTimerRef.current !== null) {
          window.clearTimeout(scrollIdleTimerRef.current);
        }
        scrollIdleTimerRef.current = window.setTimeout(() => {
          setIsScrolling(false);
        }, 240);
      } else {
        if (scrollIdleTimerRef.current !== null) {
          window.clearTimeout(scrollIdleTimerRef.current);
        }
        setIsScrolling(false);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        if (menuOpen) {
          closeMobileMenu();
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, closeMobileMenu]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const isShippingActive = SHIPPING_LINKS.some((item) => item.href === pathname);
  const isCompanyActive = COMPANY_LINKS.some((item) => item.href === pathname);

  function handleQuickTrack(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (!cleaned) {
      router.push("/track");
      return;
    }
    router.push(`/track/${encodeURIComponent(cleaned)}`);
    if (menuOpen) closeMobileMenu();
  }

  function linkClass(active: boolean) {
    return `rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
      active
        ? "bg-[#0A2463] text-white shadow-[0_6px_18px_-8px_rgba(10,36,99,0.55)]"
        : "text-[#0E1A33] hover:bg-[#0A2463]/[0.06] hover:text-[#0A2463]"
    }`;
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isScrolling && !menuOpen ? "-translate-y-full md:translate-y-0" : "translate-y-0"
        } ${
          scrolled
            ? "bg-[#FAF7F0]/30 backdrop-blur-md border-b border-white/25 md:bg-[#FAF7F0]/72 md:backdrop-blur-xl md:border-[#0A2463]/10 md:shadow-[0_12px_36px_-18px_rgba(6,21,56,0.2)]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 md:px-6 py-2.5">
          <Link
            href="/"
            className={`hms-logo-surface inline-flex items-center shrink-0 overflow-hidden rounded-xl bg-white px-2.5 py-1 border border-[#0A2463]/8 transition-[transform,box-shadow] duration-300 hover:scale-[1.02] ${
              scrolled
                ? "shadow-[0_4px_14px_-8px_rgba(6,21,56,0.22)]"
                : "shadow-[0_8px_22px_-12px_rgba(6,21,56,0.35)]"
            }`}
            aria-label="Happy Men Shipping Home"
          >
            <img
              src="/logo.webp"
              alt="Happy Men Shipping Ltd."
              width={560}
              height={280}
              fetchPriority="high"
              className="block h-8 sm:h-9 w-auto object-contain"
            />
          </Link>

          {/* Desktop navigation — strictly 5 semantic top-level items */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className={`hidden lg:flex items-center gap-1 rounded-full px-1.5 py-1 transition-[background-color,border-color,box-shadow] duration-500 ${
              scrolled
                ? "bg-white/75 border border-[#0A2463]/10"
                : "bg-white/85 backdrop-blur-xl border border-white/90 shadow-[0_10px_28px_-12px_rgba(6,21,56,0.32)]"
            }`}
          >
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={linkClass(pathname === "/")}
            >
              Home
            </Link>

            <Link
              href="/services"
              aria-current={pathname === "/services" ? "page" : undefined}
              className={linkClass(pathname === "/services")}
            >
              Services
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === "shipping" ? null : "shipping"))}
                aria-expanded={openDropdown === "shipping"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 cursor-pointer ${linkClass(
                  isShippingActive || openDropdown === "shipping"
                )}`}
              >
                <span>Shipping</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    openDropdown === "shipping" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openDropdown === "shipping" ? (
                <div
                  role="menu"
                  aria-label="Shipping pages"
                  className="hms-glass-dropdown absolute left-0 top-full mt-3 w-[304px] rounded-[1.25rem] p-2 z-50"
                >
                  {SHIPPING_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpenDropdown(null)}
                      className={`group block rounded-[0.875rem] px-3.5 py-2.5 transition-colors ${
                        pathname === item.href ? "bg-[#0A2463]/[0.06]" : "hover:bg-[#0A2463]/[0.04]"
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#0A2463] flex items-center justify-between">
                        <span>{item.label}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-[opacity,transform] group-hover:opacity-100 group-hover:translate-x-0 text-[#C9A24B]"
                          aria-hidden="true"
                        />
                      </p>
                      <p className="text-xs text-[#56627A] mt-0.5">{item.desc}</p>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === "company" ? null : "company"))}
                aria-expanded={openDropdown === "company"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 cursor-pointer ${linkClass(
                  isCompanyActive || openDropdown === "company"
                )}`}
              >
                <span>Company</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    openDropdown === "company" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openDropdown === "company" ? (
                <div
                  role="menu"
                  aria-label="Company pages"
                  className="hms-glass-dropdown absolute left-0 top-full mt-3 w-[304px] rounded-[1.25rem] p-2 z-50"
                >
                  {COMPANY_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setOpenDropdown(null)}
                      className={`group block rounded-[0.875rem] px-3.5 py-2.5 transition-colors ${
                        pathname === item.href ? "bg-[#0A2463]/[0.06]" : "hover:bg-[#0A2463]/[0.04]"
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#0A2463] flex items-center justify-between">
                        <span>{item.label}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-[opacity,transform] group-hover:opacity-100 group-hover:translate-x-0 text-[#C9A24B]"
                          aria-hidden="true"
                        />
                      </p>
                      <p className="text-xs text-[#56627A] mt-0.5">{item.desc}</p>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <Link
              href="/contact"
              aria-current={pathname === "/contact" ? "page" : undefined}
              className={linkClass(pathname === "/contact")}
            >
              Contact
            </Link>
          </nav>

          {/* Desktop inline tracking + Portal + Button-in-Button CTA */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <form noValidate onSubmit={handleQuickTrack} className="relative flex items-center">
              <label htmlFor="header-track" className="sr-only">
                Tracking number
              </label>
              <input
                id="header-track"
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="HMS-XXXX…"
                className="w-36 rounded-full border border-[#0A2463]/12 bg-white/75 backdrop-blur-md pl-3.5 pr-8 py-2 text-xs font-data text-[#0E1A33] placeholder:text-[#56627A]/70 focus:bg-white focus:border-[#0A2463] transition-[background-color,border-color]"
              />
              <button
                type="submit"
                aria-label="Track shipment"
                className="absolute right-2.5 text-[#56627A] hover:text-[#0A2463] cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
            <ThemeToggle />
            <Link
              href={accountHref}
              aria-current={pathname.startsWith("/account") ? "page" : undefined}
              className="inline-flex items-center gap-2 rounded-full border border-[#0A2463]/12 bg-white/70 backdrop-blur-md pl-1.5 pr-4 py-1.5 text-[13px] font-semibold text-[#0A2463] hover:bg-white transition-colors whitespace-nowrap"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A2463] text-white text-xs font-bold uppercase">
                {account ? (
                  account.firstName.charAt(0)
                ) : (
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <span>{accountLabel}</span>
            </Link>
            <Link
              href="/quote"
              className="group inline-flex items-center gap-2 rounded-full bg-[#B3141F] pl-4 pr-1.5 py-1.5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(179,20,31,0.65)] hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] whitespace-nowrap"
            >
              <span>Get a quote</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>

          {/* Tablet navigation */}
          <div className="hidden md:flex lg:hidden items-center gap-2">
            <nav aria-label="Compact navigation" className="flex items-center gap-1">
              <Link href="/" className={linkClass(pathname === "/")}>
                Home
              </Link>
              <Link href="/services" className={linkClass(pathname === "/services")}>
                Services
              </Link>
              <Link href="/contact" className={linkClass(pathname === "/contact")}>
                Contact
              </Link>
            </nav>
            <ThemeToggle className="h-10 w-10" />
            <Link
              href={accountHref}
              aria-label={accountLabel}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#0A2463]/12 bg-white/75 backdrop-blur-md text-[#0A2463] text-xs font-bold uppercase"
            >
              {account ? (
                account.firstName.charAt(0)
              ) : (
                <UserRound className="h-4 w-4" aria-hidden="true" />
              )}
            </Link>
            <Link
              href="/quote"
              className="rounded-full bg-[#B3141F] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              Get a quote
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open full navigation menu"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#0A2463]/12 bg-white/75 backdrop-blur-md px-3.5 text-xs font-semibold text-[#0A2463] cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>

          {/* Mobile compact controls — strictly 2 balanced actions so the bar never crowds */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <Link
              href={accountHref}
              aria-label={accountLabel}
              className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold uppercase backdrop-blur-md ${
                account
                  ? "border-[#0A2463] bg-[#0A2463] text-white"
                  : "border-[#0A2463]/12 bg-white/85 text-[#0A2463]"
              }`}
            >
              {account ? (
                account.firstName.charAt(0)
              ) : (
                <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </Link>
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open menu"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#0A2463]/12 bg-white/85 backdrop-blur-md px-3.5 text-sm font-semibold text-[#0A2463] cursor-pointer"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-in mobile navigation drawer rendered outside <header> */}
      <div
        aria-hidden={!menuOpen}
        inert={!menuOpen ? true : undefined}
        className={`fixed inset-0 z-50 transition-[visibility] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          menuOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
        }`}
      >
        {/* Dark frosted backdrop */}
        <div
          onClick={closeMobileMenu}
          className={`absolute inset-0 bg-[#061538]/50 backdrop-blur-sm transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Slide-in glass drawer panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
          className={`absolute right-0 top-0 bottom-0 w-[88vw] max-w-[360px] h-[100dvh] flex flex-col rounded-l-[1.75rem] bg-[#FAF7F0]/96 backdrop-blur-2xl border-l border-white/60 shadow-[-20px_0_60px_-20px_rgba(6,21,56,0.45)] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
            menuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Drawer header */}
          <div className="flex items-center justify-between border-b border-[#0A2463]/10 px-5 py-4 shrink-0">
            <Link
              href="/"
              onClick={closeMobileMenu}
              className="hms-logo-surface inline-flex items-center overflow-hidden rounded-xl bg-white px-2.5 py-1 border border-[#0A2463]/8"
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
            <div className="flex items-center gap-2">
              <ThemeToggle className="h-10 w-10" />
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#0A2463]/12 bg-white text-[#0A2463] hover:bg-[#0A2463] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Grouped navigation rows */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-6">
            <div>
              <ul className="divide-y divide-[#0A2463]/[0.07]">
                {MAIN_MOBILE_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`flex items-center justify-between py-3 px-2 rounded-[0.65rem] transition-colors ${
                          active
                            ? "text-[#0A2463] bg-[#0A2463]/[0.06]"
                            : "text-[#0E1A33] hover:bg-[#0A2463]/[0.04]"
                        }`}
                      >
                        <span className="font-display text-xl">{item.label}</span>
                        <ChevronRight className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <p className="px-2 font-condensed text-[11px] tracking-[0.14em] text-[#C9A24B]">
                Shipping
              </p>
              <ul className="mt-2 space-y-1">
                {[
                  ...SHIPPING_LINKS,
                  { href: "/track", label: "Track a parcel", desc: "Live status lookup" },
                ].map((item) => {
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`flex items-center justify-between rounded-[0.65rem] px-2.5 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[#0A2463] text-white"
                            : "text-[#0E1A33] hover:bg-[#0A2463]/[0.05]"
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronRight
                          className={`h-4 w-4 ${active ? "text-[#C9A24B]" : "text-[#56627A]/60"}`}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <p className="px-2 font-condensed text-[11px] tracking-[0.14em] text-[#C9A24B]">
                Company
              </p>
              <ul className="mt-2 space-y-1">
                {COMPANY_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`flex items-center justify-between rounded-[0.65rem] px-2.5 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[#0A2463] text-white"
                            : "text-[#0E1A33] hover:bg-[#0A2463]/[0.05]"
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronRight
                          className={`h-4 w-4 ${active ? "text-[#C9A24B]" : "text-[#56627A]/60"}`}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Pinned footer actions */}
          <div className="border-t border-[#0A2463]/10 bg-white/75 px-5 py-4 space-y-2.5 shrink-0">
            <Link
              href="/quote"
              onClick={closeMobileMenu}
              className="group flex min-h-[48px] w-full items-center justify-between rounded-full bg-[#B3141F] pl-5 pr-2 py-2 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(179,20,31,0.65)] hover:bg-[#8E0E17] transition-colors"
            >
              <span>Get a custom quote</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={accountHref}
                onClick={closeMobileMenu}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#0A2463]/15 bg-white px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#EEF2F8] transition-colors"
              >
                <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{account ? account.firstName : "Sign in"}</span>
              </Link>
              <a
                href={mobileWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#1E6B3A]/25 bg-white px-3 text-xs font-semibold text-[#1E6B3A] hover:bg-[#EDF3EC] transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
            <p className="pt-1 text-center font-data text-[11px] text-[#56627A]">
              UK +44 7414 463551 · GH +233 55 612 1881
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
