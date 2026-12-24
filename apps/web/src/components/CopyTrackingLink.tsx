"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

export function CopyTrackingLink({ trackingNo }: { trackingNo: string }) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    const url = `${window.location.origin}/track/${encodeURIComponent(trackingNo)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#0A2463]/15 bg-[#FAF7F0] px-3.5 py-1.5 text-xs font-semibold text-[#0A2463] hover:border-[#0A2463] transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#1E6B3A]" aria-hidden="true" />
          <span>Link copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copy tracking link</span>
        </>
      )}
    </button>
  );
}
