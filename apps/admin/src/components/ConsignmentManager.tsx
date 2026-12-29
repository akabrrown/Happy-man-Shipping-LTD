"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Plane, Plus, Ship } from "lucide-react";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export interface ConsignmentRow {
  id: string;
  ref: string;
  mode: "sea" | "air";
  status: string;
  planned_departure: string | null;
  eta_date: string | null;
  spn_code: string | null;
  spn_validated_at: string | null;
}

export function ConsignmentManager({ initialRows }: { initialRows: ConsignmentRow[] }) {
  const [rows, setRows] = React.useState<ConsignmentRow[]>(initialRows);
  const [showForm, setShowForm] = React.useState(false);
  const [mode, setMode] = React.useState<"sea" | "air">("sea");
  const [carrier, setCarrier] = React.useState("");
  const [vesselOrFlight, setVesselOrFlight] = React.useState("");
  const [plannedDeparture, setPlannedDeparture] = React.useState("");
  const [etaDate, setEtaDate] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/consignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          carrier,
          vesselOrFlight,
          plannedDeparture,
          etaDate,
        }),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not create consignment." });
        return;
      }
      setRows((prev) => [data.consignment, ...prev]);
      setCarrier("");
      setVesselOrFlight("");
      setPlannedDeparture("");
      setEtaDate("");
      setShowForm(false);
      setNotice({ tone: "good", text: `Consignment ${data.consignment.ref} created.` });
    } catch {
      setSaving(false);
      setNotice({ tone: "problem", text: "Network error creating consignment." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Consignments (Sea &amp; Air)
          </h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Batch UK shipments into weekly sea containers or air flights. Sea consignments require a validated Ghana SPN before dispatch.
          </p>
        </div>
        {!showForm ? (
          <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New consignment
          </Button>
        ) : null}
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Saved" : "Error"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {showForm ? (
        <form
          noValidate
          onSubmit={handleCreate}
          className="rounded-[12px] border border-[#0A2463]/25 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg text-[#0A2463]">Create sea or air consignment</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="con-mode" required>Freight mode</FieldLabel>
              <SelectInput
                id="con-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as "sea" | "air")}
              >
                <option value="sea">Sea freight (UK → Tema Port)</option>
                <option value="air">Air freight (UK → Kotoka Airport)</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="con-carrier">Carrier / Shipping line</FieldLabel>
              <TextInput
                id="con-carrier"
                placeholder="e.g. Maersk, MSC, British Airways Cargo"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="con-vessel">Vessel / Flight number</FieldLabel>
              <TextInput
                id="con-vessel"
                placeholder="e.g. MV Tema Star / BA081"
                value={vesselOrFlight}
                onChange={(e) => setVesselOrFlight(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="con-dep">Planned departure</FieldLabel>
                <TextInput
                  id="con-dep"
                  type="date"
                  value={plannedDeparture}
                  onChange={(e) => setPlannedDeparture(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="con-eta">ETA Ghana</FieldLabel>
                <TextInput
                  id="con-eta"
                  type="date"
                  value={etaDate}
                  onChange={(e) => setEtaDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <Button type="submit" variant="primary" loading={saving}>
              Create consignment
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-[500px]">
            <h2 className="font-display text-xl text-[#0A2463]">No consignments created yet</h2>
            <p className="text-sm text-[#56627A]">
              Create a weekly sea container or air flight batch to assign shipments, enter your Ghana Smart Port Note (SPN), and dispatch cargo.
            </p>
          </div>
          {!showForm ? (
            <Button type="button" variant="primary" onClick={() => setShowForm(true)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Create first consignment
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {rows.map((c) => (
            <Link
              key={c.id}
              href={`/consignments/${c.id}`}
              className="group flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-[#FAFBFD] transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-data text-base font-semibold text-[#0A2463]">{c.ref}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#4A5568]">
                    {c.mode === "air" ? (
                      <Plane className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Ship className="h-3 w-3" aria-hidden="true" />
                    )}
                    {c.mode}
                  </span>
                  <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#0A2463]">
                    {c.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-[#56627A] tabular-nums">
                  Departure: {c.planned_departure ?? "TBD"} · ETA: {c.eta_date ?? "TBD"}
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                {c.mode === "sea" ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-data font-semibold ${
                      c.spn_code
                        ? "bg-[#EDF3EC] text-[#1E6B3A]"
                        : "bg-[#FBF3DB] text-[#956400]"
                    }`}
                  >
                    {c.spn_code ? `SPN ${c.spn_code}` : "SPN pending"}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1 font-semibold text-[#0A2463]">
                  Manage
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
