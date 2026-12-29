"use client";

import * as React from "react";
import Link from "next/link";
import { Truck } from "lucide-react";
import type { ShipmentStatus } from "@hms/types";
import { AlertPanel, Button, SelectInput, StatusChip } from "@hms/ui";

export interface DispatchShipmentRow {
  id: string;
  tracking_no: string;
  status: ShipmentStatus;
  delivery_method: string;
  recipients:
    | { full_name: string; city: string; landmark: string | null; phone: string }
    | Array<{ full_name: string; city: string; landmark: string | null; phone: string }>
    | null;
}

export interface RiderOption {
  id: string;
  full_name: string;
  phone: string | null;
}

export function DispatchBoard({
  initialShipments,
  riders,
}: {
  initialShipments: DispatchShipmentRow[];
  riders: RiderOption[];
}) {
  const [rows, setRows] = React.useState<DispatchShipmentRow[]>(initialShipments);
  const [selectedRider, setSelectedRider] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function dispatchShipment(shipmentId: string) {
    setBusyId(shipmentId);
    setNotice(null);
    try {
      const driverId = selectedRider[shipmentId] || riders[0]?.id || null;
      const res = await fetch("/api/v1/admin/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipmentId,
          driverId,
          markOutForDelivery: true,
        }),
      });
      const data = await res.json();
      setBusyId(null);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not dispatch shipment." });
        return;
      }
      setRows((prev) =>
        prev.map((s) => (s.id === shipmentId ? { ...s, status: "out_for_delivery" } : s))
      );
      setNotice({ tone: "good", text: "Shipment assigned and marked Out for Delivery." });
    } catch {
      setBusyId(null);
      setNotice({ tone: "problem", text: "Network error dispatching shipment." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Ghana dispatch board
          </h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Assign cleared parcels to Ghana riders for final-mile delivery.
          </p>
        </div>
        <Link
          href="/settings/users"
          className="inline-flex min-h-[38px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
        >
          Manage riders
        </Link>
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Dispatched" : "Error"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-[520px]">
            <h2 className="font-display text-xl text-[#0A2463]">No parcels ready for dispatch yet</h2>
            <p className="text-sm text-[#56627A]">
              Once a shipment reaches <strong>Ready for collection</strong> or <strong>Out for delivery</strong> in Ghana, it appears here for rider assignment.
            </p>
          </div>
          <Link
            href="/shipments"
            className="inline-flex min-h-[38px] items-center rounded-[8px] bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
          >
            View all shipments
          </Link>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {rows.map((s) => {
            const rec = Array.isArray(s.recipients) ? s.recipients[0] : s.recipients;
            return (
              <div
                key={s.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <Link
                      href={`/shipments/${s.id}`}
                      className="font-data text-base font-semibold text-[#0A2463] hover:underline"
                    >
                      {s.tracking_no}
                    </Link>
                    <StatusChip status={s.status} />
                  </div>
                  {rec ? (
                    <p className="text-xs text-[#56627A]">
                      {rec.full_name} · {rec.city}
                      {rec.landmark ? ` (${rec.landmark})` : ""} ·{" "}
                      <span className="font-data text-[#0E1A33]">{rec.phone}</span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {riders.length > 0 ? (
                    <div className="w-48">
                      <SelectInput
                        aria-label={`Select rider for ${s.tracking_no}`}
                        value={selectedRider[s.id] ?? riders[0]!.id}
                        onChange={(e) =>
                          setSelectedRider((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                      >
                        {riders.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.full_name}
                          </option>
                        ))}
                      </SelectInput>
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    variant="primary"
                    loading={busyId === s.id}
                    onClick={() => void dispatchShipment(s.id)}
                  >
                    <Truck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Dispatch rider
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
