"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, PackageSearch } from "lucide-react";

export function HeroTrackingBar() {
  const router = useRouter();
  const [trackingNo, setTrackingNo] = React.useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = trackingNo.trim().toUpperCase();
    if (!cleaned) {
      router.push("/track");
      return;
    }
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
      <Link
        href="/quote"
        className="group inline-flex min-h-[54px] items-center justify-between sm:justify-center gap-3 rounded-full bg-[#B3141F] pl-6 pr-2 py-2 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(179,20,31,0.65)] hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] whitespace-nowrap"
      >
        <span>Get a quote</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>

      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-1 max-w-md items-center gap-1.5 rounded-full border border-[#0A2463]/12 bg-white/90 p-1.5 shadow-[0_12px_32px_-20px_rgba(6,21,56,0.28)] focus-within:border-[#0A2463] transition-colors"
      >
        <label htmlFor="hero-tracking-input" className="sr-only">
          Enter tracking number
        </label>
        <input
          id="hero-tracking-input"
          type="text"
          value={trackingNo}
          onChange={(e) => setTrackingNo(e.target.value)}
          placeholder="Track: HMS-7K3QX9PD2"
          className="flex-1 min-w-0 bg-transparent pl-4 pr-2 py-2 text-sm font-data text-[#0E1A33] placeholder:text-[#56627A]/70 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Track shipment"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538] active:scale-[0.98] transition-[background-color,transform] cursor-pointer shrink-0"
        >
          <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Track</span>
        </button>
      </form>
    </div>
  );
}
