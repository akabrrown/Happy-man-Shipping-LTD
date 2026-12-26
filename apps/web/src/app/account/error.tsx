"use client";

import * as React from "react";
import Link from "next/link";
import { AlertPanel, Button } from "@hms/ui";

export default function AccountError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-[600px] space-y-4">
      <AlertPanel tone="problem" title="Unable to load your account data">
        We could not reach the customer portal service right now. Check your internet connection or retry in a moment.
      </AlertPanel>
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="primary" onClick={() => reset()}>
          Try again
        </Button>
        <Link
          href="/contact"
          className="inline-flex min-h-[44px] items-center rounded-[6px] border border-[#D8DCE6] bg-white px-4 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
        >
          Contact support
        </Link>
      </div>
    </div>
  );
}
