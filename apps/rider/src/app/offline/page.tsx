import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline — HMS Rider",
};

export default function RiderOfflinePage() {
  return (
    <div className="mx-auto max-w-[460px] px-5 py-20 text-center space-y-5">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF2F8] text-[#0A2463]">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="font-display text-2xl font-bold text-[#0A2463]">No mobile signal</h1>
      <p className="text-sm text-[#56627A]">
        Any Proof of Delivery photos and signatures you captured are safely stored on this phone and will sync automatically when signal returns.
      </p>
      <Link
        href="/today"
        className="inline-flex min-h-[48px] items-center justify-center rounded-[8px] bg-[#0A2463] px-6 text-sm font-semibold text-white"
      >
        Open Today&apos;s Deliveries
      </Link>
    </div>
  );
}
