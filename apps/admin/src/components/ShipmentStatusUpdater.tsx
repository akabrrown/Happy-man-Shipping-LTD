"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from "@hms/types";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

const ALL_STATUSES = Object.keys(SHIPMENT_STATUS_LABELS) as ShipmentStatus[];

export function ShipmentStatusUpdater({
  shipmentId,
  currentStatus,
}: {
  shipmentId: string;
  currentStatus: ShipmentStatus;
}) {
  const router = useRouter();
  const [to, setTo] = React.useState<ShipmentStatus>(currentStatus);
  const [place, setPlace] = React.useState("");
  const [note, setNote] = React.useState("");
  const [overrideReason, setOverrideReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/v1/admin/shipments/${encodeURIComponent(shipmentId)}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to,
        place: place || undefined,
        publicPlace: place || undefined,
        note: note || undefined,
        overrideReason: overrideReason || undefined,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error?.message ?? "Transition rejected");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleUpdate} className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
      <h2 className="font-display text-xl text-[#0A2463]">Update status</h2>
      {error ? <AlertPanel tone="problem" title="Status update blocked">{error}</AlertPanel> : null}
      <div>
        <FieldLabel htmlFor="toStatus" required>New status</FieldLabel>
        <SelectInput id="toStatus" value={to} onChange={(e) => setTo(e.target.value as ShipmentStatus)}>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>{SHIPMENT_STATUS_LABELS[st]}</option>
          ))}
        </SelectInput>
      </div>
      <div>
        <FieldLabel htmlFor="place">Location</FieldLabel>
        <TextInput id="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="e.g. UK warehouse / Tema Port" />
      </div>
      <div>
        <FieldLabel htmlFor="note">Note</FieldLabel>
        <TextInput id="note" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div>
        <FieldLabel htmlFor="overrideReason" hint="Required only for out-of-order Manager overrides">Override reason (optional)</FieldLabel>
        <TextInput id="overrideReason" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
      </div>
      <Button type="submit" variant="primary" loading={saving}>Apply status change</Button>
    </form>
  );
}
