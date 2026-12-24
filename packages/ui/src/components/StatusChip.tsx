import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from "@hms/types";

export type StatusTone = "good" | "progress" | "attention" | "problem" | "neutral";

const STATUS_TONE_MAP: Record<ShipmentStatus, StatusTone> = {
  booking_received: "progress",
  received_uk: "progress",
  inspected: "progress",
  dispatched: "progress",
  in_transit: "progress",
  arrived_gh: "progress",
  customs_clearance: "attention",
  ready_for_collection: "good",
  out_for_delivery: "progress",
  delivered: "good",
  on_hold: "attention",
  delivery_failed: "problem",
  cancelled: "problem",
};

const TONE_CLASSES: Record<StatusTone, string> = {
  good: "bg-[#1E6B3A] text-white",
  progress: "bg-[#1F5F99] text-white",
  attention: "bg-[#F2B33D] text-[#0E1A33]",
  problem: "bg-[#B3141F] text-white",
  neutral: "bg-[#EEF2F8] text-[#0E1A33] border border-[#D8DCE6]",
};

function StatusIcon({ tone }: { tone: StatusTone }) {
  switch (tone) {
    case "good":
      return <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "progress":
      return <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "attention":
      return <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case "problem":
      return <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
    default:
      return <Package className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function StatusChip({
  status,
  label,
  tone,
  className = "",
}: {
  status?: ShipmentStatus;
  label?: string;
  tone?: StatusTone;
  className?: string;
}) {
  const resolvedTone = tone ?? (status ? STATUS_TONE_MAP[status] : "neutral");
  const resolvedLabel = label ?? (status ? SHIPMENT_STATUS_LABELS[status] : "Unknown");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[13px] font-condensed ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      <StatusIcon tone={resolvedTone} />
      <span>{resolvedLabel}</span>
    </span>
  );
}

export function AlertPanel({
  tone,
  title,
  children,
  className = "",
}: {
  tone: "problem" | "attention" | "good" | "info";
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    problem: "border-[#B3141F] bg-[#FDF2F2] text-[#0E1A33]",
    attention: "border-[#F2B33D] bg-[#FFFBEB] text-[#0E1A33]",
    good: "border-[#1E6B3A] bg-[#F0FDF4] text-[#0E1A33]",
    info: "border-[#1F5F99] bg-[#EEF2F8] text-[#0E1A33]",
  }[tone];

  const Icon =
    tone === "problem"
      ? XCircle
      : tone === "attention"
      ? Clock
      : tone === "good"
      ? CheckCircle2
      : Info;

  return (
    <div
      role={tone === "problem" ? "alert" : "status"}
      className={`rounded-[8px] border-l-4 border border-[#D8DCE6] p-4 ${styles} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 shrink-0 mt-0.5 text-[#0A2463]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#0E1A33]">{title}</p>
          <div className="mt-1 text-sm text-[#0E1A33]">{children}</div>
        </div>
      </div>
    </div>
  );
}
