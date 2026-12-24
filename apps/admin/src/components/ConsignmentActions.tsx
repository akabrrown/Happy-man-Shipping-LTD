"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export function ConsignmentActions({
  consignmentId,
  mode,
  spnCode,
}: {
  consignmentId: string;
  mode: "air" | "sea";
  spnCode: string | null;
}) {
  const router = useRouter();
  const [spn, setSpn] = React.useState(spnCode ?? "");
  const [bulkTo, setBulkTo] = React.useState("dispatched");
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function saveSpn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/v1/admin/consignments/${encodeURIComponent(consignmentId)}/spn`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spnCode: spn }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErr(data.error?.message ?? "Failed to record SPN");
      return;
    }
    setMsg("Ghana Smart Port Note recorded and validated.");
    router.refresh();
  }

  async function runBulkStatus(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/v1/admin/consignments/${encodeURIComponent(consignmentId)}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: bulkTo, place: "Consignment batch update", publicPlace: "In transit" }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErr(data.error?.message ?? "Consignment transition blocked");
      return;
    }
    setMsg(`Updated ${data.updatedCount ?? 0} shipments.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {msg ? <AlertPanel tone="good" title="Success">{msg}</AlertPanel> : null}
      {err ? <AlertPanel tone="problem" title="Action blocked">{err}</AlertPanel> : null}

      {mode === "sea" ? (
        <form onSubmit={saveSpn} className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
          <h2 className="font-display text-xl text-[#0A2463]">Ghana Smart Port Note (SPN)</h2>
          <div>
            <FieldLabel htmlFor="spnCode" required>SPN Code (required before sea dispatch)</FieldLabel>
            <TextInput id="spnCode" value={spn} onChange={(e) => setSpn(e.target.value)} className="font-data" required />
          </div>
          <Button type="submit" variant="secondary" loading={busy}>Record &amp; validate SPN</Button>
        </form>
      ) : null}

      <form onSubmit={runBulkStatus} className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <h2 className="font-display text-xl text-[#0A2463]">Bulk update all shipments</h2>
        <div>
          <FieldLabel htmlFor="bulkTo" required>Move all shipments in consignment to</FieldLabel>
          <SelectInput id="bulkTo" value={bulkTo} onChange={(e) => setBulkTo(e.target.value)}>
            <option value="dispatched">Dispatched from UK</option>
            <option value="in_transit">In transit</option>
            <option value="arrived_gh">Arrived in Ghana</option>
          </SelectInput>
        </div>
        <Button type="submit" variant="primary" loading={busy}>Apply bulk status</Button>
      </form>
    </div>
  );
}
