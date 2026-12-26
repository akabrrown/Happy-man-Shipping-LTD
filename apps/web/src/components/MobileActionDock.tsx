"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackageSearch, Send } from "lucide-react";

export function MobileActionDock() {
  const pathname = usePathname();
  const [isScrolling, setIsScrolling] = React.useState(false);
  const idleTimerRef = React.useRef<number | null>(null);

  const hideOnRoute =
    pathname.startsWith("/account") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/reset" ||
    pathname === "/splash";

  React.useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 24) {
        setIsScrolling(true);
        if (idleTimerRef.current !== null) {
          window.clearTimeout(idleTimerRef.current);
        }
        idleTimerRef.current = window.setTimeout(() => {
          setIsScrolling(false);
        }, 240);
      } else {
        if (idleTimerRef.current !== null) {
          window.clearTimeout(idleTimerRef.current);
        }
        setIsScrolling(false);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  if (hideOnRoute) return null;

  return (
    <div
      className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 z-30 rounded-full border border-[#0A2463]/12 bg-white/88 backdrop-blur-xl p-1.5 shadow-[0_16px_40px_-14px_rgba(6,21,56,0.3)] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] md:hidden ${
        isScrolling
          ? "translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none"
          : "translate-y-0 opacity-100"
      }`}
    >
      <div className="grid grid-cols-2 gap-1.5">
        <Link
          href="/track"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#0A2463]/12 bg-white px-3 text-sm font-semibold text-[#0A2463]"
        >
          <PackageSearch className="h-4 w-4" aria-hidden="true" />
          <span>Track</span>
        </Link>
        <Link
          href="/quote"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B3141F] px-3 text-sm font-semibold text-white"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Get a quote</span>
        </Link>
      </div>
    </div>
  );
}
