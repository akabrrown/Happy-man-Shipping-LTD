"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { formatMoney } from "@hms/types";
import { AlertPanel, Button } from "@hms/ui";

interface QuoteView {
  id: string;
  ref: string;
  contact_name: string;
  origin_city: string;
  destination_city: string;
  freight_mode: string;
  item_description: string;
  status: string;
  price_minor: number | null;
  currency: "GBP" | "GHS" | null;
  price_note: string | null;
  expires_at: string | null;
}

export default function QuoteTokenPage() {
  const params = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const quoteId = params.token;
  const accessToken = searchParams.get("access") ?? "";

  const [quote, setQuote] = React.useState<QuoteView | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!quoteId || !accessToken) {
      setError("Invalid or incomplete quote link.");
      return;
    }
    fetch(`/api/v1/quotes/${encodeURIComponent(quoteId)}?token=${encodeURIComponent(accessToken)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Quote not found");
        return res.json();
      })
      .then(setQuote)
      .catch(() => setError("We could not load this quote. It may have expired or been removed."));
  }, [quoteId, accessToken]);

  async function handleAction(action: "accept" | "reject") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/quotes/${encodeURIComponent(quoteId)}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: accessToken }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error?.message ?? "Action failed");
      setBusy(false);
      return;
    }
    if (action === "accept") {
      router.push(data.nextUrl ?? `/book?quoteId=${quoteId}`);
    } else {
      setQuote((prev) => (prev ? { ...prev, status: "rejected" } : prev));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[720px] px-4 py-12">
      {error ? (
        <AlertPanel tone="problem" title="Quote unavailable">
          <p>{error}</p>
          <Link href="/quote" className="mt-3 inline-block font-semibold text-[#0A2463] underline">
            Request a new quote →
          </Link>
        </AlertPanel>
      ) : !quote ? (
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-8 text-sm text-[#56627A]">
          Loading quote details...
        </div>
      ) : (
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 md:p-8">
          <p className="font-condensed text-xs text-[#56627A]">QUOTE {quote.ref}</p>
          <h1 className="mt-1 font-display text-3xl text-[#0A2463]">
            {quote.origin_city} → {quote.destination_city}
          </h1>
          <p className="mt-2 text-sm text-[#56627A]">{quote.item_description}</p>

          {quote.price_minor !== null && quote.currency ? (
            <div className="mt-6 rounded-[8px] bg-[#EEF2F8] p-5 border border-[#D8DCE6]">
              <p className="font-condensed text-xs text-[#56627A]">QUOTED PRICE</p>
              <p className="mt-1 font-data text-3xl text-[#0A2463]">
                {formatMoney(quote.price_minor, quote.currency)}
              </p>
              {quote.price_note ? (
                <p className="mt-2 text-sm text-[#0E1A33]">{quote.price_note}</p>
              ) : null}
              {quote.expires_at ? (
                <p className="mt-2 font-data text-xs text-[#56627A]">
                  Valid until {quote.expires_at.slice(0, 10)}
                </p>
              ) : null}
            </div>
          ) : null}

          {quote.status === "sent" ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" loading={busy} onClick={() => handleAction("accept")}>
                Accept &amp; convert to booking
              </Button>
              <Button variant="outline" loading={busy} onClick={() => handleAction("reject")}>
                Decline quote
              </Button>
            </div>
          ) : (
            <p className="mt-6 text-sm font-semibold text-[#0A2463]">
              Current quote status: <span className="uppercase">{quote.status}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
