"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, FieldLabel, SelectInput, TextareaInput } from "@hms/ui";

export default function RiderFailedPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [reason, setReason] = React.useState("not_home");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/v1/rider/deliveries/${encodeURIComponent(id)}/fail`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, note }),
    });
    router.push("/today");
  }

  return (
    <div className="min-h-screen p-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-[#B3141F]">Report failed delivery</h1>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4 rounded-[8px] border border-[#D8DCE6] bg-white p-5">
        <div>
          <FieldLabel htmlFor="reason" required>Reason</FieldLabel>
          <SelectInput id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="not_home">Recipient not home</option>
            <option value="wrong_address">Wrong or incomplete address</option>
            <option value="refused">Recipient refused delivery</option>
            <option value="other">Other</option>
          </SelectInput>
        </div>
        <div>
          <FieldLabel htmlFor="note">Reschedule note</FieldLabel>
          <TextareaInput id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <Button type="submit" variant="danger" size="rider" loading={saving}>
          Submit failed attempt
        </Button>
      </form>
    </div>
  );
}
