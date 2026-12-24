import Link from "next/link";
import { notFound } from "next/navigation";
import { SHIPMENT_STATUS_LABELS, type ShipmentStatus } from "@hms/types";
import { RouteTimeline, StatusChip, type RouteNode } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function AccountShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  const { data: shipment } = await supabase
    .from("shipments")
    .select("id, tracking_no, status, freight_mode, estimated_arrival, packages(id, label_code, description, condition), status_history(to_status, at, public_place, note)")
    .eq("id", id)
    .maybeSingle();

  if (!shipment) notFound();

  const history = (shipment.status_history ?? []) as Array<{
    to_status: ShipmentStatus;
    at: string;
    public_place: string | null;
    note: string | null;
  }>;

  const nodes: RouteNode[] = history.map((h, i) => ({
    id: `${h.to_status}-${i}`,
    label: SHIPMENT_STATUS_LABELS[h.to_status],
    date: h.at.slice(0, 16).replace("T", " ") + " UTC",
    place: h.public_place,
    note: h.note,
    state: i === history.length - 1 ? "current" : "completed",
  }));

  const packages = (shipment.packages ?? []) as Array<{
    id: string;
    label_code: string;
    description: string;
    condition: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-condensed text-xs text-[#56627A]">SHIPMENT DETAIL</p>
          <h1 className="font-data text-2xl text-[#0A2463]">{shipment.tracking_no}</h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusChip status={shipment.status} />
          <Link
            href={`/account/support?shipmentId=${shipment.id}`}
            className="rounded-[6px] border border-[#D8DCE6] px-3.5 py-2 text-xs font-semibold text-[#0A2463]"
          >
            Report an issue
          </Link>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
        <h2 className="font-display text-xl text-[#0A2463] mb-4">Route history</h2>
        {nodes.length === 0 ? (
          <p className="text-sm text-[#56627A]">Booking received. Waiting for UK warehouse intake.</p>
        ) : (
          <RouteTimeline nodes={nodes} />
        )}
      </div>

      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
        <h2 className="font-display text-xl text-[#0A2463] mb-4">Packages ({packages.length})</h2>
        <div className="space-y-2.5">
          {packages.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between rounded-[6px] border border-[#D8DCE6] p-3 text-sm">
              <div>
                <p className="font-data text-[#0A2463]">{p.label_code}</p>
                <p className="text-[#56627A]">{p.description}</p>
              </div>
              <span className="font-condensed text-xs uppercase text-[#0E1A33]">{p.condition}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
