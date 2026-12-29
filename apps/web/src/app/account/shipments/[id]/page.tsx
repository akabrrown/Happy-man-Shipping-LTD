import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  FileText,
  LifeBuoy,
  MapPin,
  Phone,
  Plane,
  Ship,
} from "lucide-react";
import {
  formatMoney,
  SHIPMENT_STATUS_LABELS,
  type CurrencyCode,
  type ShipmentStatus,
} from "@hms/types";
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

  const recipient = Array.isArray(shipment.recipient)
    ? shipment.recipient[0]
    : shipment.recipient;
  const booking = Array.isArray(shipment.booking)
    ? shipment.booking[0]
    : shipment.booking;
  const invoices = (
    (shipment.invoices ?? []) as Array<{
      id: string;
      number: string | null;
      currency: CurrencyCode;
      status: string;
      total_minor: number;
    }>
  ).filter((inv) => inv.status !== "draft");

  const isAir = shipment.freight_mode === "air";
  const recipientInitials = recipient?.full_name
    ? recipient.full_name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s: string) => s[0]?.toUpperCase())
        .join("")
    : "GH";

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="space-y-3 border-b border-[#E4E7EE] pb-6">
        <Link
          href="/account/shipments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#56627A] hover:text-[#0A2463] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All shipments</span>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-data text-2xl sm:text-3xl font-semibold tracking-tight text-[#0A2463]">
              {shipment.tracking_no}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#56627A]">
              {booking?.ref ? (
                <span className="font-data text-[#0E1A33]">Booking {booking.ref}</span>
              ) : null}
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 font-medium uppercase text-[#4A5568]">
                {isAir ? (
                  <Plane className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Ship className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{shipment.freight_mode} freight</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 font-medium text-[#4A5568]">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span>
                  {shipment.delivery_method === "home_delivery"
                    ? "Ghana door delivery"
                    : "Nsawam branch pickup"}
                </span>
              </span>
              {shipment.estimated_arrival ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF3DB] px-2.5 py-0.5 font-medium text-[#956400] tabular-nums">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  <span>ETA {shipment.estimated_arrival}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusChip status={shipment.status} />
            <Link
              href={`/account/support?shipmentId=${shipment.id}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
            >
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Report an issue</span>
            </Link>
          </div>
        </div>
      </header>

      {shipment.status === "booking_received" &&
      booking &&
      booking.status !== "cancelled" ? (
        <ShipmentBookingActions
          bookingId={booking.id}
          initialCollectionMethod={
            booking.collection_method as "dropoff" | "pickup"
          }
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[12px] border border-[#E4E7EE] bg-white p-6">
          <div className="mb-5">
            <h2 className="font-display text-lg text-[#0A2463]">Route history</h2>
            <p className="text-xs text-[#56627A]">
              Warehouse intake, vessel dispatch, customs, and delivery scans
            </p>
          </div>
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
            <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] font-display text-sm font-semibold text-[#0A2463]">
                  {recipientInitials}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0E1A33]">
                    {recipient.full_name}
                  </h2>
                  <p className="text-xs text-[#56627A]">Ghana recipient</p>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#EEF1F6] pt-4 text-xs text-[#56627A]">
                <p className="inline-flex items-center gap-2 font-data font-medium text-[#0E1A33]">
                  <Phone className="h-3.5 w-3.5 text-[#7A869A]" aria-hidden="true" />
                  <span>{recipient.phone}</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-[#7A869A] mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {recipient.address_line}, {recipient.city}
                    {recipient.region ? `, ${recipient.region}` : ""}
                  </span>
                </p>
                {recipient.landmark ? (
                  <p className="text-[#4A5568]">
                    <strong className="font-semibold text-[#0E1A33]">Landmark:</strong>{" "}
                    {recipient.landmark}
                  </p>
                ) : null}
                {recipient.digital_address ? (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F8] px-2.5 py-0.5 font-data font-semibold text-[#0A2463]">
                    <span>GPS: {recipient.digital_address}</span>
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {invoices.length > 0 ? (
            <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-4">
              <h2 className="font-display text-lg text-[#0A2463]">
                Linked invoices
              </h2>
              <div className="divide-y divide-[#EEF1F6]">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-sm"
                  >
                    <div>
                      <p className="font-data font-semibold text-[#0A2463]">
                        {inv.number ?? "Invoice"}
                      </p>
                      <p className="text-xs capitalize text-[#56627A] tabular-nums">
                        {inv.status.replace("_", " ")} ·{" "}
                        {formatMoney(inv.total_minor, inv.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/v1/invoices/${inv.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#D8DCE6] bg-white px-2.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB]"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </a>
                      {inv.status === "issued" || inv.status === "part_paid" ? (
                        <Link
                          href={`/account/pay/${inv.id}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] bg-[#B3141F] px-3 text-xs font-semibold text-white hover:bg-[#8E0E17]"
                        >
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pay</span>
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Packages & Declared Inventory */}
      <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg text-[#0A2463]">
            Packages &amp; declared inventory ({packages.length})
          </h2>
          <p className="text-xs text-[#56627A]">
            Piece labels, intake weights, and condition logs
          </p>
        </div>

        {packages.length === 0 ? (
          <p className="text-sm text-[#56627A]">
            Package labels will appear once intake is logged at the UK warehouse.
          </p>
        ) : (
          <div className="divide-y divide-[#EEF1F6]">
            {packages.map((p) => (
              <div key={p.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2 text-sm">
                  <div>
                    <p className="font-data font-semibold text-[#0A2463]">
                      {p.label_code}
                    </p>
                    <p className="text-xs text-[#56627A] mt-0.5">
                      {p.description}
                      {p.weight_kg ? ` · ${p.weight_kg} kg` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#4A5568]">
                    {p.condition}
                  </span>
                </div>
                {p.inventory_items && p.inventory_items.length > 0 ? (
                  <ul className="pt-1 text-xs text-[#56627A] space-y-1">
                    {p.inventory_items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-[#0E1A33]">{item.description}</span>
                        <span className="font-data tabular-nums text-[#0A2463]">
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
