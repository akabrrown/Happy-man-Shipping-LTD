import Link from "next/link";
import { ArrowRight, MapPin, Plane, Ship } from "lucide-react";
import { StatusChip } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function AccountShipmentsPage() {
  const supabase = await createServerSupabase();
  const { data: shipments } = await supabase
    .from("shipments")
    .select(
      "id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at, recipient:recipients(full_name, city, region)"
    )
    .order("created_at", { ascending: false });

  const rows = shipments ?? [];
  const inTransitCount = rows.filter(
    (s: any) => !["delivered", "cancelled", "ready_for_collection", "out_for_delivery"].includes(s.status)
  ).length;
  const finalMileCount = rows.filter((s: any) =>
    ["ready_for_collection", "out_for_delivery"].includes(s.status)
  ).length;
  const deliveredCount = rows.filter((s: any) => s.status === "delivered").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
            Shipment Overview
          </p>
          <h1 className="font-display text-3xl text-[#0A2463]">Your shipments</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/quote"
            className="inline-flex min-h-[42px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-4 py-2 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8] transition-colors"
          >
            Request quote
          </Link>
          <Link
            href="/book"
            className="inline-flex min-h-[42px] items-center rounded-[8px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E0E17] transition-colors"
          >
            New booking
          </Link>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[10px] border border-[#D8DCE6] bg-white p-4">
          <p className="font-condensed text-[11px] uppercase tracking-wider text-[#56627A]">
            Active / In Transit
          </p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#0A2463]">
            {inTransitCount}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#D8DCE6] bg-white p-4">
          <p className="font-condensed text-[11px] uppercase tracking-wider text-[#56627A]">
            Ready / Out in GH
          </p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#0A2463]">
            {finalMileCount}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#D8DCE6] bg-white p-4">
          <p className="font-condensed text-[11px] uppercase tracking-wider text-[#56627A]">
            Delivered
          </p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#1E6B3A]">
            {deliveredCount}
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-display text-xl text-[#0A2463]">No shipments linked to your account yet</p>
          <p className="mt-1.5 max-w-[540px] text-sm text-[#56627A]">
            Request a custom quote for personal barrels, boxes, or commercial cargo — or book directly to generate your tracking number immediately.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/quote"
              className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#B3141F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E0E17]"
            >
              Get a custom quote
            </Link>
            <Link
              href="/book"
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
            >
              Book shipment
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((s: any) => {
            const rec = Array.isArray(s.recipient) ? s.recipient[0] : s.recipient;
            const ModeIcon = s.freight_mode === "air" ? Plane : Ship;
            return (
              <Link
                key={s.id}
                href={`/account/shipments/${s.id}`}
                className="group block rounded-[12px] border border-[#D8DCE6] bg-white p-5 transition-all duration-200 hover:border-[#0A2463] hover:shadow-[0_12px_28px_-18px_rgba(6,21,56,0.25)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-data text-lg font-semibold text-[#0A2463]">{s.tracking_no}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0A2463]">
                        <ModeIcon className="h-3 w-3" aria-hidden="true" />
                        {s.freight_mode} freight
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#56627A]">
                      {rec ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#0A2463]" aria-hidden="true" />
                          To {rec.full_name} · {rec.city}
                          {rec.region ? `, ${rec.region}` : ""}
                        </span>
                      ) : null}
                      {s.estimated_arrival ? (
                        <span className="tabular-nums">Est. arrival {s.estimated_arrival}</span>
                      ) : (
                        <span className="tabular-nums">Booked {s.created_at.slice(0, 10)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusChip status={s.status} />
                    <ArrowRight
                      className="h-4 w-4 text-[#56627A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0A2463]"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
