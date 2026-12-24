"use client";

import * as React from "react";
import { AlertPanel, Button, FieldLabel, SelectInput, TextareaInput } from "@hms/ui";

export default function AccountSupportPage() {
  const [category, setCategory] = React.useState("delay");
  const [message, setMessage] = React.useState("");
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/v1/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, message }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error?.message ?? "Could not create ticket.");
      return;
    }
    setSubmittedRef(data.ref);
    setMessage("");
  }

  return (
    <div className="max-w-[640px]">
      <h1 className="font-display text-3xl text-[#0A2463]">Support tickets</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        Report a delivery issue, delay, or question about your shipment.
      </p>

      {submittedRef ? (
        <div className="mt-4">
          <AlertPanel tone="good" title={`Ticket ${submittedRef} opened`}>
            Our support team has been alerted and will reply shortly.
          </AlertPanel>
        </div>
      ) : null}
      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Ticket error">{error}</AlertPanel>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <div>
          <FieldLabel htmlFor="category" required>Category</FieldLabel>
          <SelectInput id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="delay">Delay</option>
            <option value="damage">Damaged item</option>
            <option value="missing_item">Missing item</option>
            <option value="payment">Payment / invoice</option>
            <option value="other">Other</option>
          </SelectInput>
        </div>
        <div>
          <FieldLabel htmlFor="message" required>Details</FieldLabel>
          <TextareaInput id="message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
        </div>
        <Button type="submit" variant="primary" loading={loading}>Submit support ticket</Button>
      </form>
    </div>
  );
}
