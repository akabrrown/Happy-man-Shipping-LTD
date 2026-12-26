import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, FileText } from "lucide-react";
import { formatMoney, SHIPMENT_STATUS_LABELS, type CurrencyCode, type ShipmentStatus } from "@hms/types";
import { RouteTimeline, StatusChip, type RouteNode } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";
import { ShipmentBookingActions } from "@/components/ShipmentBookingActions";

export default async function AccountShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  const { data: shipment } = await supabase
    .from("shipments")
    .select(
      "id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, delivered_at, booking:bookings(id, ref, collection_method, status), recipient:recipients(full_name, phone, address_line, city, region, landmark, digital_address), packages(id, label_code, description, category, weight_kg, condition, inventory_items(id, description, quantity, condition)), status_history(to_status, at, public_place, note), invoices(id, number, currency, status, total_minor)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!shipment) notFound();

  const history = (
    (shipment.status_history ?? []) as Array<{
      to_status: ShipmentStatus;
      at: string;
      public_place: string | null;
      note: string | null;
    }>
  ).sort((a, b) => a.at.localeCompare(b.at));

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
    category: string;
    weight_kg: number | null;
    condition: string;
    inventory_items?: Array<{
      id: string;
      description: string;
      quantity: number;
      condition: string | null;
    }>;
  }>;

  const recipient = Array.isArray(shipment.recipient) ? shipment.recipient[0] : shipment.recipient;
  const booking = Array.isArray(shipment.booking) ? shipment.booking[0] : shipment.booking;
  const invoices = ((shipment.invoices ?? []) as Array<{
    id: string;
    number: string | null;
    currency: CurrencyCode;
    status: string;
    total_minor: number;
  }>).filter((inv) => inv.status !== "draft");

  return (
    <div className="space-y-6">
      <Link
        href="/account/shipments"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2463] hover:text-[#B3141F]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All shipments</span>
      </Link>

      <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
            Shipment Detail {booking?.ref ? `· Booking ${booking.ref}` : ""}
          </p>
          <h1 className="mt-0.5 font-data text-2xl font-semibold text-[#0A2463]">
            {shipment.tracking_no}
          </h1>
          <p className="mt-1 text-xs text-[#56627A] uppercase">
            {shipment.freight_mode} freight ·{" "}
            {shipment.delivery_method === "home_delivery"
              ? "Ghana door delivery"
              : "Nsawam branch pickup"}
            {shipment.estimated_arrival ? ` · Est. arrival ${shipment.estimated_arrival}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusChip status={shipment.status} />
          <Link
            href={`/account/support?shipmentId=${shipment.id}`}
            className="inline-flex min-h-[38px] items-center rounded-[6px] border border-[#D8DCE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            Report an issue
          </Link>
        </div>
      </div>

      {shipment.status === "booking_received" && booking && booking.status !== "cancelled" ? (
        <ShipmentBookingActions
          bookingId={booking.id}
          initialCollectionMethod={booking.collection_method as "dropoff" | "pickup"}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[12px] border border-[#D8DCE6] bg-white p-6">
          <h2 className="font-display text-xl text-[#0A2463] mb-4">Route history</h2>
          {nodes.length === 0 ? (
            <p className="text-sm text-[#56627A]">
              Booking received. Waiting for UK warehouse intake scan at Freeman&apos;s Yard (LU7 9HL) or scheduled home pickup.
            </p>
          ) : (
            <RouteTimeline nodes={nodes} />
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {recipient ? (
            <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-1.5">
              <p className="font-condensed text-xs uppercase tracking-wider text-[#56627A]">
                Ghana Recipient
              </p>
              <p className="font-semibold text-base text-[#0A2463]">{recipient.full_name}</p>
              <p className="font-data text-xs text-[#0E1A33]">{recipient.phone}</p>
              <p className="text-sm text-[#56627A]">
                {recipient.address_line}, {recipient.city}
                {recipient.region ? `, ${recipient.region}` : ""}
              </p>
              {recipient.landmark ? (
                <p className="text-xs text-[#56627A]">Landmark: {recipient.landmark}</p>
              ) : null}
              {recipient.digital_address ? (
                <p className="font-data text-xs text-[#0A2463]">
                  GhanaPostGPS: {recipient.digital_address}
                </p>
              ) : null}
            </div>
          ) : null}

          {invoices.length > 0 ? (
            <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-3">
              <h2 className="font-display text-lg text-[#0A2463]">Linked invoices</h2>
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#EEF2F8] bg-[#FAF7F0] p-3 text-sm"
                >
                  <div>
                    <p className="font-data font-semibold text-[#0A2463]">
                      {inv.number ?? "Invoice"}
                    </p>
                    <p className="font-condensed text-xs uppercase text-[#56627A]">
                      {inv.status.replace("_", " ")} · {formatMoney(inv.total_minor, inv.currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/v1/invoices/${inv.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] border border-[#D8DCE6] bg-white px-2.5 text-xs font-semibold text-[#0A2463]"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </a>
                    {inv.status === "issued" || inv.status === "part_paid" ? (
                      <Link
                        href={`/account/pay/${inv.id}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] bg-[#B3141F] px-3 text-xs font-semibold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pay</span>
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6">
        <h2 className="font-display text-xl text-[#0A2463] mb-4">
          Packages &amp; declared inventory ({packages.length})
        </h2>
        {packages.length === 0 ? (
          <p className="text-sm text-[#56627A]">Package labels will appear once intake is logged.</p>
        ) : (
          <div className="space-y-3">
            {packages.map((p) => (
              <div key={p.id} className="rounded-[8px] border border-[#D8DCE6] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-data font-semibold text-[#0A2463]">{p.label_code}</p>
                    <p className="text-[#56627A]">
                      {p.description}
                      {p.weight_kg ? ` · ${p.weight_kg} kg` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 font-condensed text-xs uppercase text-[#0E1A33]">
                    Condition: {p.condition}
                  </span>
                </div>
                {p.inventory_items && p.inventory_items.length > 0 ? (
                  <ul className="border-t border-[#EEF2F8] pt-2 text-xs text-[#56627A] space-y-1">
                    {p.inventory_items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between">
                        <span>{item.description}</span>
                        <span className="font-data tabular-nums">
                          Qty {item.quantity}
                          {item.condition ? ` (${item.condition})` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
