"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertPanel, Button } from "@hms/ui";

export function ShipmentBookingActions({
  bookingId,
  initialCollectionMethod,
}: {
  bookingId: string;
  initialCollectionMethod: "dropoff" | "pickup";
}) {
  const router = useRouter();
  const [collectionMethod, setCollectionMethod] = React.useState<"dropoff" | "pickup">(
    initialCollectionMethod
  );
  const [savingMethod, setSavingMethod] = React.useState(false);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function handleMethodSwitch(next: "dropoff" | "pickup") {
    if (next === collectionMethod || savingMethod) return;
    setSavingMethod(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionMethod: next }),
      });
      const data = await res.json();
      setSavingMethod(false);
      if (!res.ok) {
        setFeedback({
          tone: "problem",
          text: data.error?.message ?? "Could not update collection method.",
        });
        return;
      }
      setCollectionMethod(next);
      setFeedback({
        tone: "good",
        text:
          next === "pickup"
            ? "Switched to UK home collection. Our team will confirm your pickup window."
            : "Switched to LU7 9HL warehouse drop-off.",
      });
      router.refresh();
    } catch {
      setSavingMethod(false);
      setFeedback({ tone: "problem", text: "Network error updating booking." });
    }
  }

  async function handleCancelBooking() {
    setCancelling(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setCancelling(false);
      if (!res.ok) {
        setFeedback({
          tone: "problem",
          text: data.error?.message ?? "Could not cancel booking.",
        });
        return;
      }
      setConfirmCancel(false);
      router.refresh();
    } catch {
      setCancelling(false);
      setFeedback({ tone: "problem", text: "Network error cancelling booking." });
    }
  }

  return (
    <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-[#0A2463]">Pre-intake booking controls</h2>
          <p className="text-xs text-[#56627A]">
            Available before your packages are scanned into our UK warehouse.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingMethod}
            onClick={() => handleMethodSwitch("dropoff")}
            className={`min-h-[38px] rounded-[6px] px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              collectionMethod === "dropoff"
                ? "bg-[#0A2463] text-white"
                : "border border-[#D8DCE6] bg-white text-[#0A2463] hover:bg-[#EEF2F8]"
            }`}
          >
            UK Warehouse Drop-off
          </button>
          <button
            type="button"
            disabled={savingMethod}
            onClick={() => handleMethodSwitch("pickup")}
            className={`min-h-[38px] rounded-[6px] px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              collectionMethod === "pickup"
                ? "bg-[#0A2463] text-white"
                : "border border-[#D8DCE6] bg-white text-[#0A2463] hover:bg-[#EEF2F8]"
            }`}
          >
            UK Home Pickup
          </button>
        </div>
      </div>

      {feedback ? (
        <AlertPanel tone={feedback.tone} title={feedback.tone === "good" ? "Updated" : "Action blocked"}>
          {feedback.text}
        </AlertPanel>
      ) : null}

      <div className="border-t border-[#EEF2F8] pt-3 flex flex-wrap items-center justify-between gap-3">
        {!confirmCancel ? (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="text-xs font-semibold text-[#B3141F] underline hover:text-[#8E0E17] cursor-pointer"
          >
            Cancel this booking before handover
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-[#B3141F]">
              Confirm cancelling this booking?
            </span>
            <Button
              type="button"
              variant="danger"
              loading={cancelling}
              onClick={handleCancelBooking}
            >
              Yes, cancel booking
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={cancelling}
              onClick={() => setConfirmCancel(false)}
            >
              Keep booking
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
