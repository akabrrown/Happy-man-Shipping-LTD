"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from "lucide-react";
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
  shipment?:
    | { id: string; tracking_no: string }
    | Array<{ id: string; tracking_no: string }>
    | null;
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
  const [payingProvider, setPayingProvider] = React.useState<
    "stripe" | "paystack" | null
  >(null);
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

  const ship = invoice
    ? Array.isArray(invoice.shipment)
      ? invoice.shipment[0]
      : invoice.shipment
    : null;

  const isGhs = invoice?.currency === "GHS";
  const isPaid =
    invoice !== null && (invoice.balance_minor <= 0 || invoice.status === "paid");

  const paystackOption = invoice ? (
    <div
      className={`rounded-[12px] border p-5 ${
        isGhs ? "border-[#0A2463] bg-white" : "border-[#E4E7EE] bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#FBF3DB] text-[#956400]">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#0E1A33]">Paystack Ghana</p>
            <p className="text-xs text-[#56627A]">
              MTN MoMo · Telecel Cash · AT Money · Card
            </p>
          </div>
        </div>
        {isGhs ? (
          <span className="rounded-full bg-[#FBF3DB] px-2.5 py-0.5 text-[11px] font-semibold text-[#956400]">
            Recommended
          </span>
        ) : null}
      </div>
      <div className="mt-4">
        <Button
          variant={isGhs ? "primary" : "secondary"}
          className="w-full"
          loading={payingProvider === "paystack"}
          disabled={offline || payingProvider !== null}
          onClick={() => startPayment("paystack")}
        >
          Pay {formatMoney(invoice.balance_minor, invoice.currency)} via Paystack
        </Button>
      </div>
    </div>
  ) : null;

  const stripeOption = invoice ? (
    <div
      className={`rounded-[12px] border p-5 ${
        !isGhs ? "border-[#0A2463] bg-white" : "border-[#E4E7EE] bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#EEF2F8] text-[#0A2463]">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#0E1A33]">Stripe Checkout</p>
            <p className="text-xs text-[#56627A]">
              UK &amp; International Debit / Credit Card · Apple Pay
            </p>
          </div>
        </div>
        {!isGhs ? (
          <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0A2463]">
            Recommended
          </span>
        ) : null}
      </div>
      <div className="mt-4">
        <Button
          variant={!isGhs ? "primary" : "secondary"}
          className="w-full"
          loading={payingProvider === "stripe"}
          disabled={offline || payingProvider !== null}
          onClick={() => startPayment("stripe")}
        >
          Pay {formatMoney(invoice.balance_minor, invoice.currency)} via Stripe
        </Button>
      </div>
    </div>
  ) : null;

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-[#E4E7EE] pb-6">
        <Link
          href="/account/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#56627A] hover:text-[#0A2463] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to invoices</span>
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
              {invoice?.number ?? "Pay invoice"}
            </h1>
            <p className="text-sm text-[#56627A]">
              {ship
                ? `Shipment ${ship.tracking_no} · Official receipt issued upon settlement`
                : "Review your itemised balance and choose a payment gateway."}
            </p>
          </div>

          {invoice ? (
            <div className="text-left sm:text-right tabular-nums">
              <p className="text-xs text-[#56627A]">
                {isPaid ? "Status" : "Balance due"}
              </p>
              {isPaid ? (
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-base font-semibold text-[#1E6B3A]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Paid in full</span>
                </p>
              ) : (
                <p className="font-data text-2xl font-semibold text-[#0A2463]">
                  {formatMoney(invoice.balance_minor, invoice.currency)}
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {offline ? (
        <div className="flex items-center gap-2.5 rounded-[10px] border border-[#E5D3A1] bg-[#FBF6E8] px-4 py-3 text-xs font-medium text-[#956400]">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>You are offline. Reconnect to launch secure checkout.</span>
        </div>
      ) : null}

      {loadingInvoice ? (
        <div
          className="grid gap-6 lg:grid-cols-12"
          role="status"
          aria-label="Loading invoice details"
        >
          <div className="lg:col-span-7 h-56 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
          <div className="lg:col-span-5 h-56 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
        </div>
      ) : loadError || !invoice ? (
        <AlertPanel tone="problem" title="Invoice unavailable">
          {loadError ?? "We could not find an issued invoice matching this link."}
        </AlertPanel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Itemised Statement */}
          <div className="lg:col-span-7 rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF1F6] pb-4">
              <h2 className="font-display text-lg text-[#0A2463]">
                Itemised statement
              </h2>
              <a
                href={`/api/v1/invoices/${invoice.id}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </a>
            </div>

            {invoice.invoice_lines && invoice.invoice_lines.length > 0 ? (
              <div className="divide-y divide-[#F0F2F7] text-sm">
                {invoice.invoice_lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0"
                  >
                    <span className="text-[#0E1A33]">
                      {line.description}{" "}
                      <span className="text-xs text-[#56627A]">× {line.quantity}</span>
                    </span>
                    <span className="font-data font-medium tabular-nums text-[#0A2463]">
                      {formatMoney(line.amount_minor, invoice.currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="border-t border-[#EEF1F6] pt-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#56627A]">
                <span>Invoice total</span>
                <span className="font-data font-medium text-[#0E1A33]">
                  {formatMoney(invoice.total_minor, invoice.currency)}
                </span>
              </div>
              {invoice.paid_minor > 0 ? (
                <div className="flex justify-between text-[#1E6B3A]">
                  <span>Paid to date</span>
                  <span className="font-data font-medium">
                    -{formatMoney(invoice.paid_minor, invoice.currency)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[#EEF1F6] pt-2.5 text-base font-semibold text-[#0A2463]">
                <span>Balance due</span>
                <span className="font-data">
                  {formatMoney(invoice.balance_minor, invoice.currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Payment Gateways */}
          <div className="lg:col-span-5 space-y-4">
            {payError ? (
              <AlertPanel tone="problem" title="Payment error">
                {payError}
              </AlertPanel>
            ) : null}

            {isPaid ? (
              <AlertPanel tone="good" title="Paid in full">
                This invoice has zero balance remaining. Use Print / PDF to save a copy.
              </AlertPanel>
            ) : isGhs ? (
              <>
                {paystackOption}
                {stripeOption}
              </>
            ) : (
              <>
                {stripeOption}
                {paystackOption}
              </>
            )}

            <p className="flex items-start gap-2.5 px-1 text-xs text-[#56627A]">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#1E6B3A] mt-0.5"
                aria-hidden="true"
              />
              <span>
                Payments are processed directly by Paystack or Stripe over TLS. Happy Men Shipping never stores card or Mobile Money PINs.
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
