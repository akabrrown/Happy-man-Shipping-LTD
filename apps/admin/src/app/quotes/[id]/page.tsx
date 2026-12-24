"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput, TextareaInput } from "@hms/ui";

export default function QuoteDetailWorkspace() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [priceMajor, setPriceMajor] = React.useState("");
  const [currency, setCurrency] = React.useState<"GBP" | "GHS">("GBP");
  const [priceNote, setPriceNote] = React.useState("");
  const [expiryDays, setExpiryDays] = React.useState("14");
  const [saving, setSaving] = React.useState(false);
  const [sentUrl, setSentUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const expiresAt = new Date(Date.now() + Number(expiryDays) * 86400 * 1000).toISOString();
    const res = await fetch(`/api/v1/admin/quotes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        priceMinor: Math.round(Number(priceMajor) * 100),
        currency,
        priceNote,
        expiresAt,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to send quote.");
      return;
    }
    setSentUrl(data.quoteUrl);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[720px] p-6">
      <h1 className="font-display text-3xl text-[#0A2463]">Price &amp; send quote</h1>
      {sentUrl ? (
        <div className="mt-4">
          <AlertPanel tone="good" title="Quote sent to customer">
            Secure acceptance link: <span className="font-data text-xs break-all">{sentUrl}</span>
          </AlertPanel>
        </div>
      ) : null}
      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Error">{error}</AlertPanel>
        </div>
      ) : null}

      <form onSubmit={handleSend} className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="price" required>Quoted price</FieldLabel>
            <TextInput id="price" type="number" step="0.01" value={priceMajor} onChange={(e) => setPriceMajor(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="currency" required>Currency</FieldLabel>
            <SelectInput id="currency" value={currency} onChange={(e) => setCurrency(e.target.value as "GBP" | "GHS")}>
              <option value="GBP">GBP (£)</option>
              <option value="GHS">GHS</option>
            </SelectInput>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="expiryDays" required>Valid for (days)</FieldLabel>
          <TextInput id="expiryDays" type="number" min={1} max={90} value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} required />
        </div>

        <div>
          <FieldLabel htmlFor="priceNote">What is included / excluded</FieldLabel>
          <TextareaInput id="priceNote" rows={3} value={priceNote} onChange={(e) => setPriceNote(e.target.value)} placeholder="Includes UK collection and sea freight to Accra. Excludes Ghana customs duties." />
        </div>

        <Button type="submit" variant="primary" loading={saving}>Send quote to customer</Button>
      </form>
    </div>
  );
}
