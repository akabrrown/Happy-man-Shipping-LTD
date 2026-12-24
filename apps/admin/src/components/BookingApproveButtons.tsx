"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@hms/ui";

export function BookingApproveButtons({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function act(action: "approve" | "return") {
    setBusy(true);
    await fetch(`/api/v1/admin/bookings/${encodeURIComponent(bookingId)}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="primary" loading={busy} onClick={() => act("approve")}>
        Approve
      </Button>
      <Button size="sm" variant="outline" loading={busy} onClick={() => act("return")}>
        Return
      </Button>
    </div>
  );
}
