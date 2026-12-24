"use client";

import Link from "next/link";
import { PackageSearch, Send } from "lucide-react";

export function MobileActionDock() {
  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 z-30 rounded-full border border-[#0A2463]/12 bg-white/88 backdrop-blur-xl p-1.5 shadow-[0_16px_40px_-14px_rgba(6,21,56,0.3)] md:hidden">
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
