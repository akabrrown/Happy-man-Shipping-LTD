"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export interface AdminInvoiceRow {
  id: string;
  number: string | null;
  currency: CurrencyCode;
  status: string;
  total_minor: number;
  payment_rule: string;
  issued_at: string | null;
  shipment_id: string | null;
}

export interface ShipmentChoice {
  id: string;
  tracking_no: string;
  freight_mode: string;
}

export function InvoiceManager({
  initialInvoices,
  shipments,
}: {
  initialInvoices: AdminInvoiceRow[];
  shipments: ShipmentChoice[];
}) {
  const [rows, setRows] = React.useState<AdminInvoiceRow[]>(initialInvoices);
  const [showForm, setShowForm] = React.useState(false);
  const [shipmentId, setShipmentId] = React.useState(shipments[0]?.id ?? "");
  const [currency, setCurrency] = React.useState<"GBP" | "GHS">("GBP");
  const [paymentRule, setPaymentRule] = React.useState("before_delivery");
  const [description, setDescription] = React.useState("UK to Ghana freight charge");
  const [amountMajor, setAmountMajor] = React.useState("");
  const [dueAt, setDueAt] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(amountMajor);
    if (!shipmentId) {
      setNotice({ tone: "problem", text: "Select a shipment first (create one via Log UK Intake if none exist)." });
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setNotice({ tone: "problem", text: "Enter a valid positive amount." });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipmentId,
          currency,
          paymentRule,
          description,
          amountMajor: numeric,
          dueAt,
        }),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not issue invoice." });
        return;
      }
      setRows((prev) => [data.invoice, ...prev]);
      setAmountMajor("");
      setShowForm(false);
      setNotice({
        tone: "good",
        text: `Invoice ${data.invoice.number} issued and visible in the customer's portal.`,
      });
    } catch {
      setSaving(false);
      setNotice({ tone: "problem", text: "Network error issuing invoice." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">Invoices</h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Issue unique numbered invoices (GBP or GHS) linked to shipments for online Paystack/Stripe or branch payment.
          </p>
        </div>
        {!showForm ? (
          <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Create &amp; issue invoice
          </Button>
        ) : null}
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Invoice issued" : "Error"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {showForm ? (
        <form
          noValidate
          onSubmit={handleCreate}
          className="rounded-[12px] border border-[#0A2463]/25 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg text-[#0A2463]">Issue new invoice</h2>
          {shipments.length === 0 ? (
            <AlertPanel tone="problem" title="No shipments available">
              Log a UK intake shipment first at{" "}
              <Link href="/intake/new" className="underline font-semibold">
                /intake/new
              </Link>{" "}
              before issuing an invoice.
            </AlertPanel>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="inv-ship" required>Shipment</FieldLabel>
                <SelectInput
                  id="inv-ship"
                  value={shipmentId}
                  onChange={(e) => setShipmentId(e.target.value)}
                >
                  {shipments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tracking_no} ({s.freight_mode.toUpperCase()})
                    </option>
                  ))}
                </SelectInput>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="inv-curr" required>Currency</FieldLabel>
                  <SelectInput
                    id="inv-curr"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "GBP" | "GHS")}
                  >
                    <option value="GBP">GBP (£)</option>
                    <option value="GHS">GHS (GH₵)</option>
                  </SelectInput>
                </div>
                <div>
                  <FieldLabel htmlFor="inv-amt" required>Amount</FieldLabel>
                  <TextInput
                    id="inv-amt"
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="e.g. 180.00"
                    value={amountMajor}
                    onChange={(e) => setAmountMajor(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="inv-desc" required>Line item description</FieldLabel>
                <TextInput
                  id="inv-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="inv-rule">Payment rule</FieldLabel>
                <SelectInput
                  id="inv-rule"
                  value={paymentRule}
                  onChange={(e) => setPaymentRule(e.target.value)}
                >
                  <option value="before_delivery">Before delivery release</option>
                  <option value="before_dispatch">Before UK dispatch</option>
                  <option value="at_dropoff">At drop-off / collection</option>
                  <option value="on_arrival">On arrival in Ghana</option>
                  <option value="deposit_balance">Deposit + balance</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="inv-due">Due date (optional)</FieldLabel>
                <TextInput
                  id="inv-due"
                  type="date"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            {shipments.length > 0 ? (
              <Button type="submit" variant="primary" loading={saving}>
                Issue invoice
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
            <h2 className="font-display text-xl text-[#0A2463]">No invoices issued yet</h2>
            <p className="text-sm text-[#56627A]">
              Create an invoice linked to any shipment so the customer can pay online via Paystack or Stripe or settle at your UK/Ghana branch.
            </p>
          </div>
          {!showForm ? (
            <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Create first invoice
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E4E7EE] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#EEF1F6] bg-[#FAFBFD] text-xs font-semibold text-[#56627A]">
              <tr>
                <th className="p-3.5">Invoice #</th>
                <th className="p-3.5">Rule</th>
                <th className="p-3.5">Total</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F6]">
              {rows.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#FAFBFD]">
                  <td className="p-3.5 font-data font-semibold text-[#0A2463]">
                    {inv.number ?? "Draft"}
                  </td>
                  <td className="p-3.5 text-xs text-[#56627A]">
                    {inv.payment_rule.replace("_", " ")}
                  </td>
                  <td className="p-3.5 font-data tabular-nums">
                    {formatMoney(inv.total_minor, inv.currency)}
                  </td>
                  <td className="p-3.5">
                    <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#0A2463]">
                      {inv.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                      {inv.shipment_id ? (
                        <Link
                          href={`/shipments/${inv.shipment_id}/label`}
                          className="inline-flex items-center gap-1 text-[#0A2463] hover:text-[#B3141F]"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Labels</span>
                        </Link>
                      ) : null}
                      <Link href="/payments" className="text-[#0A2463] underline">
                        Record payment
                      </Link>
                    </div>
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
