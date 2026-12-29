import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

export default function WebOfflinePage() {
  return (
    <div className="mx-auto max-w-[520px] px-4 py-20 text-center space-y-5">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF2F8] text-[#0A2463]">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="font-display text-3xl text-[#0A2463]">You are currently offline</h1>
      <p className="text-sm text-[#56627A]">
        Check your mobile data or Wi-Fi connection to load live shipment tracking, submit a quote, or open your account.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full bg-[#0A2463] px-5 text-sm font-semibold text-white hover:bg-[#061538]"
        >
          Try again
        </Link>
        <a
          href="tel:+447414463551"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#D8DCE6] bg-white px-5 text-sm font-semibold text-[#0A2463]"
        >
          Call UK +44 7414 463551
        </a>
      </div>
    </div>
  );
}
