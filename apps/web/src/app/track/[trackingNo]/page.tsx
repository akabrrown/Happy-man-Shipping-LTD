import Link from "next/link";
import { getPublicClient } from "@hms/database";
import {
  isValidTrackingNo,
  normalizeTrackingNo,
  SHIPMENT_MILESTONE_ORDER,
  SHIPMENT_STATUS_LABELS,
  type PublicTrackResponse,
  type ShipmentStatus,
} from "@hms/types";
import { AlertPanel, RouteTimeline, StatusChip, type RouteNode } from "@hms/ui";
import { TrackSearchForm } from "@/components/TrackSearchForm";
import { CopyTrackingLink } from "@/components/CopyTrackingLink";

function getNextStepText(status: ShipmentStatus, eta: string | null): string {
  const etaSuffix = eta ? ` (estimated ${eta})` : "";
  switch (status) {
    case "booking_received":
      return "Next: drop off at Freeman's Yard or await UK collection.";
    case "received_uk":
      return "Next: inspection, labelling, and consignment loading.";
    case "inspected":
      return "Next: dispatch on the upcoming UK departure.";
    case "dispatched":
    case "in_transit":
      return `Next: arrives in Ghana${etaSuffix}.`;
    case "arrived_gh":
      return "Next: Ghana customs clearance and branch check-in.";
    case "customs_clearance":
      return "Next: release to our Nsawam Adoagyiri branch.";
    case "ready_for_collection":
      return "Next: rider dispatch for delivery or branch pick-up.";
    case "out_for_delivery":
      return "Next: handover to recipient today. Please keep your phone on.";
    case "delivered":
      return "Completed: delivered and signed for.";
    case "on_hold":
      return "Action needed: shipment is temporarily on hold.";
    case "delivery_failed":
      return "Next: our Ghana dispatcher will reschedule delivery.";
    default:
      return "Check below for milestone history.";
  }
}

export default async function TrackResultPage({
  params,
}: {
  params: Promise<{ trackingNo: string }>;
}) {
  const { trackingNo } = await params;
  const normalized = normalizeTrackingNo(decodeURIComponent(trackingNo));

  let result: PublicTrackResponse | null = null;
  if (isValidTrackingNo(normalized)) {
    try {
      const supabase = getPublicClient();
      const { data } = await supabase.rpc("public_track", { p_tracking_no: normalized });
      if (data) result = data as PublicTrackResponse;
    } catch {
      result = null;
    }
  }

  const historyMap = new Map<ShipmentStatus, { at: string; place: string | null }>();
  if (result) {
    for (const h of result.history) {
      historyMap.set(h.status, { at: h.at, place: h.place });
    }
  }

  const currentIdx = result ? SHIPMENT_MILESTONE_ORDER.indexOf(result.currentStatus) : -1;
  const nodes: RouteNode[] = result
    ? SHIPMENT_MILESTONE_ORDER.map((st, idx) => {
        const entry = historyMap.get(st);
        let state: RouteNode["state"] = "future";
        if (result!.currentStatus === "on_hold" && idx === Math.max(0, currentIdx)) {
          state = "hold";
        } else if (idx < currentIdx || (result!.currentStatus === "delivered" && idx === currentIdx)) {
          state = "completed";
        } else if (idx === currentIdx) {
          state = "current";
        }
        return {
          id: st,
          label: SHIPMENT_STATUS_LABELS[st],
          date: entry ? entry.at.slice(0, 16).replace("T", " ") + " UTC" : null,
          place: entry?.place ?? null,
          state,
        };
      })
    : [];

  return (
    <div className="mx-auto max-w-[820px] px-4 py-12">
      <TrackSearchForm initialValue={normalized} />

      {!result ? (
        <div className="mt-8 rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <h1 className="font-display text-2xl text-[#0A2463]">We could not find that tracking number</h1>
          <p className="mt-2 text-sm text-[#56627A]">
            Check the characters on your receipt (for example{" "}
            <span className="font-data">HMS-7K3QX9PD2</span>). Newly submitted bookings appear once
            approved by our team.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/447414463551?text=${encodeURIComponent(
                `Hello Happy Men Shipping, please help me check tracking number ${normalized}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[6px] bg-[#1E6B3A] px-4 py-2 text-sm font-semibold text-white"
            >
              Ask us on WhatsApp
            </a>
            <Link
              href="/track"
              className="rounded-[6px] border border-[#D8DCE6] px-4 py-2 text-sm font-semibold text-[#0A2463]"
            >
              Clear search
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-condensed text-xs text-[#56627A]">TRACKING NUMBER</p>
                <p className="font-data text-2xl text-[#0A2463]">{result.trackingNo}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <CopyTrackingLink trackingNo={result.trackingNo} />
                <StatusChip status={result.currentStatus} />
              </div>
            </div>

            <p className="mt-4 text-base font-semibold text-[#0E1A33]">
              {getNextStepText(result.currentStatus, result.estimatedArrival)}
            </p>
            <p className="mt-1 text-sm text-[#56627A]">
              Mode: <span className="uppercase font-semibold">{result.freightMode}</span>
              {result.estimatedArrival ? ` · Est. arrival: ${result.estimatedArrival}` : ""}
            </p>
          </div>

          {result.currentStatus === "on_hold" || result.currentStatus === "delivery_failed" ? (
            <AlertPanel tone="attention" title="Shipment needs attention">
              <p>
                <strong>What is confirmed:</strong> Your shipment is currently marked{" "}
                {SHIPMENT_STATUS_LABELS[result.currentStatus]}.
              </p>
              <p className="mt-1">
                <strong>Likely reason:</strong> Customs inspection, unpaid balance, or recipient
                unavailability.
              </p>
              <p className="mt-1">
                <strong>What you can do next:</strong> Message us on WhatsApp with your tracking
                number so our team can resolve it promptly.
              </p>
              <a
                href={`https://wa.me/447414463551?text=${encodeURIComponent(
                  `Hello, my shipment ${result.trackingNo} is ${SHIPMENT_STATUS_LABELS[result.currentStatus]}. Please advise.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block rounded-[6px] bg-[#1E6B3A] px-4 py-2 text-xs font-semibold text-white"
              >
                Chat on WhatsApp
              </a>
            </AlertPanel>
          ) : null}

          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
            <h2 className="font-display text-xl text-[#0A2463] mb-5">Route milestones</h2>
            <RouteTimeline nodes={nodes} />
          </div>
        </div>
      )}
    </div>
  );
}
