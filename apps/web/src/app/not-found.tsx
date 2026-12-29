import Link from "next/link";
import { ArrowLeft, PackageSearch, Send } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[680px] px-4 sm:px-6 py-20 sm:py-28 text-center space-y-6">
      <p className="font-data text-xs font-semibold uppercase tracking-[0.16em] text-[#56627A]">
        Error 404
      </p>
      <h1 className="font-display text-3xl sm:text-5xl tracking-[-0.02em] text-[#0A2463]">
        We could not find that page
      </h1>
      <p className="mx-auto max-w-[46ch] text-sm sm:text-base text-[#56627A] leading-relaxed">
        The link may have moved or the tracking URL may be incomplete. Choose where you want to go next.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#0A2463] px-5 text-sm font-semibold text-white hover:bg-[#061538] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <Link
          href="/track"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[#D8DCE6] bg-white px-5 text-sm font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
        >
          <PackageSearch className="h-4 w-4" aria-hidden="true" />
          <span>Track a parcel</span>
        </Link>
        <Link
          href="/quote"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#B3141F] px-5 text-sm font-semibold text-white hover:bg-[#8E0E17] transition-colors"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Get a quote</span>
        </Link>
      </div>
    </div>
  );
}
