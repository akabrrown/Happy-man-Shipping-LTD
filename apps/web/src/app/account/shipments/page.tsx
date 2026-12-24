import Link from "next/link";
import { StatusChip } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function AccountShipmentsPage() {
  const supabase = await createServerSupabase();
  const { data: shipments } = await supabase
    .from("shipments")
    .select("id, tracking_no, status, freight_mode, estimated_arrival, created_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-[#0A2463]">Your shipments</h1>
        <Link
          href="/book"
          className="rounded-[6px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white"
        >
          New booking
        </Link>
      </div>

      {!shipments || shipments.length === 0 ? (
        <div className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-semibold text-[#0A2463]">No shipments yet</p>
          <p className="mt-1 text-sm text-[#56627A]">
            Request a custom quote or start a booking to track your UK-to-Ghana cargo here.
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/quote" className="rounded-[6px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white">
              Get a quote
            </Link>
            <Link href="/book" className="rounded-[6px] border border-[#D8DCE6] px-4 py-2 text-sm font-semibold text-[#0A2463]">
              Book shipment
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {shipments.map((s) => (
            <Link
              key={s.id}
              href={`/account/shipments/${s.id}`}
              className="block rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-data text-lg text-[#0A2463]">{s.tracking_no}</p>
                  <p className="text-xs text-[#56627A] uppercase mt-0.5">
                    {s.freight_mode} freight
                    {s.estimated_arrival ? ` · Est. arrival ${s.estimated_arrival}` : ""}
                  </p>
                </div>
                <StatusChip status={s.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
