"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function PrintLabelToolbar({
  shipmentId,
  trackingNo,
  packageCount,
}: {
  shipmentId: string;
  trackingNo: string;
  packageCount: number;
}) {
  return (
    <div className="print:hidden sticky top-0 z-30 border-b border-[#D8DCE6] bg-white/95 backdrop-blur px-4 py-3">
      <div className="mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/shipments/${shipmentId}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] border border-[#D8DCE6] px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to {trackingNo}</span>
          </Link>
          <span className="text-xs text-[#56627A]">
            {packageCount} parcel label{packageCount === 1 ? "" : "s"} · 4×6 in (100×150 mm) thermal / A4 ready
          </span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538] cursor-pointer"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print labels</span>
        </button>
      </div>
    </div>
  );
}
