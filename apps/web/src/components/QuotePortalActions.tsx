"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertPanel, Button, TextInput } from "@hms/ui";

export function QuotePortalActions({
  quoteId,
  status,
  expiresAt,
}: {
  quoteId: string;
  status: string;
  expiresAt: string | null;
}) {
  const router = useRouter();
  const [accepting, setAccepting] = React.useState(false);
  const [declining, setDeclining] = React.useState(false);
  const [showDeclineBox, setShowDeclineBox] = React.useState(false);
  const [declineReason, setDeclineReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const isExpired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false;

  async function handleAccept() {
    setAccepting(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/quotes/${encodeURIComponent(quoteId)}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setAccepting(false);
      if (!res.ok) {
        setError(data.error?.message ?? "Could not accept quote.");
        return;
      }
      router.push(data.nextUrl ?? `/book?quoteId=${encodeURIComponent(quoteId)}`);
      router.refresh();
    } catch {
      setAccepting(false);
      setError("Network error while accepting quote.");
    }
  }

  async function handleDecline(e: React.FormEvent) {
    e.preventDefault();
    setDeclining(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/quotes/${encodeURIComponent(quoteId)}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: declineReason }),
      });
      const data = await res.json();
      setDeclining(false);
      if (!res.ok) {
        setError(data.error?.message ?? "Could not decline quote.");
        return;
      }
      setShowDeclineBox(false);
      router.refresh();
    } catch {
      setDeclining(false);
      setError("Network error while declining quote.");
    }
  }

  if (status === "accepted") {
    return (
      <div className="pt-3 border-t border-[#EEF2F8] flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#1E6B3A]">
          Quote accepted — complete your booking details to generate a tracking number.
        </span>
        <Link
          href={`/book?quoteId=${encodeURIComponent(quoteId)}`}
          className="inline-flex min-h-[38px] items-center rounded-[6px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17]"
        >
          Complete booking
        </Link>
      </div>
    );
  }

  if (status !== "sent" || isExpired) {
    return null;
  }

  return (
    <div className="pt-3 border-t border-[#EEF2F8] space-y-3">
      {error ? (
        <AlertPanel tone="problem" title="Quote action failed">
          {error}
        </AlertPanel>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button type="button" variant="primary" loading={accepting} onClick={handleAccept}>
          Accept quote &amp; book
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={accepting || declining}
          onClick={() => setShowDeclineBox((v) => !v)}
        >
          Decline
        </Button>
      </div>

      {showDeclineBox ? (
        <form noValidate onSubmit={handleDecline} className="flex flex-wrap items-center gap-2 pt-1">
          <div className="flex-1 min-w-[200px]">
            <TextInput
              placeholder="Optional note (e.g. timing or weight changed)"
              maxLength={500}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
          </div>
          <Button type="submit" variant="danger" loading={declining}>
            Confirm decline
          </Button>
        </form>
      ) : null}
    </div>
  );
}
