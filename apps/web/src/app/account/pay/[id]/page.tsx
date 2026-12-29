"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { AlertPanel, Button } from "@hms/ui";

interface InvoiceSummary {
  id: string;
  number: string | null;
  currency: CurrencyCode;
  status: string;
  subtotal_minor: number;
  discount_minor: number;
  total_minor: number;
  paid_minor: number;
  balance_minor: number;
  due_at: string | null;
  issued_at: string | null;
  shipment?: { id: string; tracking_no: string } | Array<{ id: string; tracking_no: string }> | null;
  invoice_lines?: Array<{
    id: string;
    description: string;
    quantity: number;
    unit_minor: number;
    amount_minor: number;
  }>;
}

export default function AccountPayInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = React.useState<InvoiceSummary | null>(null);
  const [loadingInvoice, setLoadingInvoice] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [payingProvider, setPayingProvider] = React.useState<"stripe" | "paystack" | null>(null);
  const [payError, setPayError] = React.useState<string | null>(null);
  const [offline, setOffline] = React.useState(false);

  React.useEffect(() => {
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingInvoice(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/v1/invoices/${encodeURIComponent(id)}/pay`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(data.error?.message ?? "Could not load invoice details.");
          setLoadingInvoice(false);
          return;
        }
        setInvoice(data.invoice);
        setLoadingInvoice(false);
      } catch {
        if (!cancelled) {
          setLoadError("Network error while loading invoice summary.");
          setLoadingInvoice(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function startPayment(provider: "stripe" | "paystack") {
    if (offline) {
      setPayError("You are offline. Reconnect to launch secure checkout.");
      return;
    }
    setPayingProvider(provider);
    setPayError(null);
    try {
      const res = await fetch(`/api/v1/invoices/${encodeURIComponent(id)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error?.message ?? "Could not start payment.");
        setPayingProvider(null);
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch {
      setPayError("Network error starting payment.");
      setPayingProvider(null);
    }
  }

  return (
    <div className="max-w-[640px] space-y-6">
      <Link
        href="/account/invoices"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2463] hover:text-[#B3141F]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to invoices</span>
      </Link>

      <div>
        <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
          Online Checkout
        </p>
        <h1 className="font-display text-3xl text-[#0A2463]">Pay invoice</h1>
        <p className="mt-1.5 text-sm text-[#56627A]">
          Review your itemised balance below and choose your preferred payment gateway. Official receipts are issued automatically upon settlement.
        </p>
      </div>

      {loadingInvoice ? (
        <div className="space-y-3" role="status" aria-label="Loading invoice details">
          <div className="h-44 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
          <div className="h-24 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
        </div>
      ) : loadError || !invoice ? (
        <AlertPanel tone="problem" title="Invoice unavailable">
          {loadError ?? "We could not find an issued invoice matching this link."}
        </AlertPanel>
      ) : (
        <>
          <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
              <div>
                <p className="font-data text-lg font-semibold text-[#0A2463]">
                  {invoice.number ?? "Issued Invoice"}
                </p>
                {(() => {
                  const ship = Array.isArray(invoice.shipment)
                    ? invoice.shipment[0]
                    : invoice.shipment;
                  return ship ? (
                    <p className="font-data text-xs text-[#56627A]">
                      Shipment {ship.tracking_no}
                    </p>
                  ) : null;
                })()}
              </div>
              <a
                href={`/api/v1/invoices/${invoice.id}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border border-[#D8DCE6] px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </a>
            </div>

            {invoice.invoice_lines && invoice.invoice_lines.length > 0 ? (
              <div className="space-y-2 text-sm">
                {invoice.invoice_lines.map((line) => (
                  <div key={line.id} className="flex items-center justify-between gap-3">
                    <span className="text-[#0E1A33]">
                      {line.description}{" "}
                      <span className="text-xs text-[#56627A]">× {line.quantity}</span>
                    </span>
                    <span className="font-data tabular-nums text-[#0A2463]">
                      {formatMoney(line.amount_minor, invoice.currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="border-t border-[#EEF2F8] pt-3 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#56627A]">
                <span>Invoice total</span>
                <span className="font-data">{formatMoney(invoice.total_minor, invoice.currency)}</span>
              </div>
              {invoice.paid_minor > 0 ? (
                <div className="flex justify-between text-[#1E6B3A]">
                  <span>Paid to date</span>
                  <span className="font-data">-{formatMoney(invoice.paid_minor, invoice.currency)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-base font-semibold text-[#0A2463]">
                <span>Balance due</span>
                <span className="font-data">{formatMoney(invoice.balance_minor, invoice.currency)}</span>
              </div>
            </div>
          </div>

          {payError ? (
            <AlertPanel tone="problem" title="Payment error">
              {payError}
            </AlertPanel>
          ) : null}

          {invoice.balance_minor <= 0 || invoice.status === "paid" ? (
            <AlertPanel tone="good" title="Paid in full">
              This invoice has zero balance remaining. You can print or save a copy using the PDF button above.
            </AlertPanel>
          ) : invoice.currency === "GHS" ? (
            <div className="grid gap-3">
              <Button
                variant="primary"
                loading={payingProvider === "paystack"}
                disabled={offline || payingProvider !== null}
                onClick={() => startPayment("paystack")}
              >
                Pay {formatMoney(invoice.balance_minor, invoice.currency)} via Paystack (MTN MoMo / Telecel / Card)
              </Button>
              <Button
                variant="secondary"
                loading={payingProvider === "stripe"}
                disabled={offline || payingProvider !== null}
                onClick={() => startPayment("stripe")}
              >
                Pay via Stripe (International Card / Apple Pay)
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <Button
                variant="primary"
                loading={payingProvider === "stripe"}
                disabled={offline || payingProvider !== null}
                onClick={() => startPayment("stripe")}
              >
                Pay {formatMoney(invoice.balance_minor, invoice.currency)} via Stripe (UK Card / Apple Pay)
              </Button>
              <Button
                variant="secondary"
                loading={payingProvider === "paystack"}
                disabled={offline || payingProvider !== null}
                onClick={() => startPayment("paystack")}
              >
                Pay via Paystack (Ghana Mobile Money / Card)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
