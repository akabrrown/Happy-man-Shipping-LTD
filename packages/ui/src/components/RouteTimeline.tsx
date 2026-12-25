import * as React from "react";
import { AlertTriangle, Check } from "lucide-react";

export interface RouteNode {
  id: string;
  label: string;
  date?: string | null;
  place?: string | null;
  note?: string | null;
  actor?: string | null;
  state: "completed" | "current" | "future" | "hold";
}

/**
 * Signature HMS component: "The Route"
 * Supports two modes:
 * - `variant="tracking"` (default): live shipment milestones with completed / current / hold / future states.
 * - `variant="process"`: numbered 01..0N journey overview for marketing pages (no misleading "half-finished" state).
 */
export function RouteTimeline({
  nodes,
  orientation = "vertical",
  variant = "tracking",
  className = "",
}: {
  nodes: RouteNode[];
  orientation?: "vertical" | "horizontal";
  variant?: "tracking" | "process";
  className?: string;
}) {
  if (orientation === "horizontal" && variant === "process") {
    return (
      <ol
        className={`relative grid grid-cols-1 gap-4 md:grid-cols-5 md:gap-3 ${className}`}
        aria-label="How shipping works steps"
      >
        {/* Animated horizontal track line behind desktop nodes */}
        <span
          aria-hidden="true"
          className="hidden md:block absolute top-[20px] left-[10%] right-[10%] h-[2px] bg-[#0A2463]/12 overflow-hidden rounded-full"
        >
          <span className="hms-route-draw block h-full w-full bg-gradient-to-r from-[#0A2463] via-[#C9A24B] to-[#0A2463]" />
        </span>
        {nodes.map((node, index) => {
          const isLast = index === nodes.length - 1;
          const num = String(index + 1).padStart(2, "0");
          return (
            <li
              key={node.id}
              className="relative flex md:flex-col items-start md:items-center gap-3 md:gap-2.5 text-left md:text-center group"
            >
              {/* Mobile vertical connector line */}
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className="md:hidden absolute left-[19px] top-[40px] bottom-[-16px] w-[2px] bg-[#0A2463]/20"
                />
              ) : null}

              <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A2463] text-white font-data text-xs ring-4 ring-white border-2 border-[#C9A24B]/80 shadow-[0_6px_16px_-8px_rgba(10,36,99,0.55)] transition-transform duration-300 group-hover:scale-105">
                {num}
              </span>

              <div className="flex-1 w-full rounded-[0.85rem] border border-[#0A2463]/8 bg-[#FAF7F0]/75 px-3.5 py-2.5 transition-all duration-300 group-hover:bg-white group-hover:border-[#C9A24B]/55 group-hover:shadow-[0_10px_24px_-16px_rgba(6,21,56,0.2)]">
                <p className="font-semibold text-sm text-[#0A2463] leading-snug">
                  {node.label}
                </p>
                {node.place ? (
                  <p className="mt-0.5 text-xs text-[#56627A] leading-snug">{node.place}</p>
                ) : null}
                {node.note ? (
                  <p className="mt-1 text-xs text-[#0E1A33]">{node.note}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  if (orientation === "horizontal") {
    return (
      <ol
        className={`relative grid grid-cols-1 gap-4 md:grid-cols-5 ${className}`}
        aria-label="Shipping route milestones"
      >
        {nodes.map((node, index) => {
          const isLast = index === nodes.length - 1;
          return (
            <li key={node.id} className="relative flex flex-col gap-2.5">
              <div className="flex items-center">
                <NodeDot state={node.state} />
                {!isLast ? (
                  <div
                    aria-hidden="true"
                    className={`hidden md:block h-[2px] flex-1 ${
                      node.state === "completed" ? "bg-[#0A2463]" : "bg-[#D8DCE6]"
                    }`}
                  />
                ) : null}
              </div>
              <div>
                <p className="font-semibold text-sm text-[#0A2463]">{node.label}</p>
                {node.date ? (
                  <p className="font-data text-xs text-[#56627A] mt-0.5">{node.date}</p>
                ) : null}
                {node.place ? (
                  <p className="text-xs text-[#56627A]">{node.place}</p>
                ) : null}
                {node.note ? (
                  <p className="text-xs text-[#0E1A33] mt-1">{node.note}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className={`space-y-0 ${className}`} aria-label="Shipping route milestones">
      {nodes.map((node, index) => {
        const isLast = index === nodes.length - 1;
        return (
          <li key={node.id} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast ? (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-7 bottom-0 w-[2px] ${
                  node.state === "completed" ? "bg-[#0A2463]" : "bg-[#D8DCE6]"
                }`}
              />
            ) : null}
            <div className="relative z-10 mt-0.5">
              <NodeDot state={node.state} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="font-semibold text-[#0E1A33]">{node.label}</p>
                {node.date ? (
                  <span className="font-data text-xs text-[#56627A]">{node.date}</span>
                ) : null}
              </div>
              {node.place ? (
                <p className="text-sm text-[#56627A]">{node.place}</p>
              ) : null}
              {node.note ? (
                <p className="mt-1 text-sm text-[#0E1A33] bg-[#EEF2F8] rounded-[6px] px-3 py-1.5 border border-[#D8DCE6]">
                  {node.note}
                </p>
              ) : null}
              {node.actor ? (
                <p className="mt-1 text-xs text-[#56627A]">Updated by {node.actor}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function NodeDot({ state }: { state: RouteNode["state"] }) {
  if (state === "completed") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A2463] text-white">
        <Check className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="hms-node-current flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C9A24B] ring-4 ring-[#FAF7F0] border-2 border-[#0A2463]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#0A2463]" />
      </span>
    );
  }
  if (state === "hold") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2B33D] text-[#0E1A33]">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white border-2 border-[#D8DCE6]" />
  );
}
