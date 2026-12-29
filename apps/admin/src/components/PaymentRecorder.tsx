"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export interface AdminPaymentRow {
  id: string;
  method: string;
  provider: string;
  status: string;
  amount_minor: number;
  currency: CurrencyCode;
  reference: string | null;
  fx_rate: number | null;
  paid_at: string | null;
}

export interface OpenInvoiceOption {
  id: string;
  number: string | null;
  currency: CurrencyCode;
  total_minor: number;
}

export function PaymentRecorder({
  initialPayments,
  openInvoices,
}: {
  initialPayments: AdminPaymentRow[];
  openInvoices: OpenInvoiceOption[];
}) {
  const [rows, setRows] = React.useState<AdminPaymentRow[]>(initialPayments);
  const [showForm, setShowForm] = React.useState(false);
  const [invoiceId, setInvoiceId] = React.useState(openInvoices[0]?.id ?? "");
  const [method, setMethod] = React.useState("mobile_money");
  const [currency, setCurrency] = React.useState<CurrencyCode>(
    openInvoices[0]?.currency ?? "GHS"
  );
  const [amountMajor, setAmountMajor] = React.useState("");
  const [reference, setReference] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(amountMajor);
    if (!invoiceId || !Number.isFinite(numeric) || numeric <= 0 || reference.trim().length < 2) {
      setNotice({
        tone: "problem",
        text: "Select an invoice, enter a positive amount, and include a payment reference.",
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const amountMinor = Math.round(numeric * 100);
      const res = await fetch("/api/v1/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          method,
          amountMinor,
          currency,
          reference: reference.trim(),
        }),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not record payment." });
        return;
      }
      setRows((prev) => [
        {
          id: data.id,
          method,
          provider: "manual",
          status: "succeeded",
          amount_minor: amountMinor,
          currency,
          reference: reference.trim(),
          fx_rate: null,
          paid_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setAmountMajor("");
      setReference("");
      setShowForm(false);
      setNotice({ tone: "good", text: "Manual payment recorded against invoice." });
    } catch {
      setSaving(false);
      setNotice({ tone: "problem", text: "Network error recording payment." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">Payments</h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Track Stripe &amp; Paystack settlements and log offline cash, bank transfer, or branch Mobile Money receipts.
          </p>
        </div>
        {!showForm ? (
          <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Record offline payment
          </Button>
        ) : null}
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Recorded" : "Error"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {showForm ? (
        <form
          noValidate
          onSubmit={handleRecord}
          className="rounded-[12px] border border-[#0A2463]/25 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg text-[#0A2463]">Record manual / branch payment</h2>
          {openInvoices.length === 0 ? (
            <AlertPanel tone="problem" title="No open invoices">
              Issue an invoice first on{" "}
              <Link href="/invoices" className="underline font-semibold">
                /invoices
              </Link>{" "}
              before recording a payment.
            </AlertPanel>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="pay-inv" required>Open invoice</FieldLabel>
                <SelectInput
                  id="pay-inv"
                  value={invoiceId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setInvoiceId(nextId);
                    const found = openInvoices.find((i) => i.id === nextId);
                    if (found) setCurrency(found.currency);
                  }}
                >
                  {openInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.number ?? "Invoice"} ({formatMoney(inv.total_minor, inv.currency)})
                    </option>
                  ))}
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="pay-method" required>Payment method</FieldLabel>
                <SelectInput
                  id="pay-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="mobile_money">Ghana Mobile Money (MTN / Telecel / AT)</option>
                  <option value="cash_gh">Cash (Ghana Branch)</option>
                  <option value="cash_uk">Cash (UK Warehouse)</option>
                  <option value="uk_bank">UK Bank Transfer</option>
                  <option value="gh_bank">Ghana Bank Transfer</option>
                </SelectInput>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="pay-curr" required>Currency</FieldLabel>
                  <SelectInput
                    id="pay-curr"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  >
                    <option value="GHS">GHS</option>
                    <option value="GBP">GBP</option>
                  </SelectInput>
                </div>
                <div>
                  <FieldLabel htmlFor="pay-amt" required>Amount received</FieldLabel>
                  <TextInput
                    id="pay-amt"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amountMajor}
                    onChange={(e) => setAmountMajor(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="pay-ref" required>Receipt / MoMo / Bank reference</FieldLabel>
                <TextInput
                  id="pay-ref"
                  placeholder="e.g. MOMO-9837412 or CASH-NSAWAM-01"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            {openInvoices.length > 0 ? (
              <Button type="submit" variant="primary" loading={saving}>
                Save payment
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-[480px]">
            <h2 className="font-display text-xl text-[#0A2463]">No payments recorded yet</h2>
            <p className="text-sm text-[#56627A]">
              Online Stripe and Paystack payments appear automatically. Use the button to log cash, bank transfers, or branch MoMo receipts.
            </p>
          </div>
          {!showForm ? (
            <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Record offline payment
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E4E7EE] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#EEF1F6] bg-[#FAFBFD] text-xs font-semibold text-[#56627A]">
              <tr>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Provider</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">FX Rate</th>
                <th className="p-3.5">Reference</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F6]">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="p-3.5 text-xs">{p.method}</td>
                  <td className="p-3.5 uppercase font-condensed text-xs">{p.provider}</td>
                  <td className="p-3.5 font-data tabular-nums">
                    {formatMoney(p.amount_minor, p.currency)}
                  </td>
                  <td className="p-3.5 font-data text-xs">{p.fx_rate ?? "—"}</td>
                  <td className="p-3.5 font-data text-xs">{p.reference ?? "—"}</td>
                  <td className="p-3.5">
                    <span className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#1E6B3A]">
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
