"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { AlertPanel, Button } from "@hms/ui";

export default function AccountPayInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function startPayment(provider: "stripe" | "paystack") {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/invoices/${encodeURIComponent(id)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not start payment.");
        setLoading(false);
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch {
      setError("Network error starting payment.");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-[540px]">
      <h1 className="font-display text-3xl text-[#0A2463]">Pay invoice</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        Choose your preferred payment gateway. Receipts are generated automatically once confirmed.
      </p>
      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Payment error">{error}</AlertPanel>
        </div>
      ) : null}
      <div className="mt-6 grid gap-3">
        <Button variant="primary" loading={loading} onClick={() => startPayment("stripe")}>
          Pay in GBP (Card / Apple Pay via Stripe)
        </Button>
        <Button variant="secondary" loading={loading} onClick={() => startPayment("paystack")}>
          Pay in GHS (Mobile Money / Card via Paystack)
        </Button>
      </div>
    </div>
  );
}
