import { notFound, redirect } from "next/navigation";
import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { PrintLabelToolbar } from "@/components/PrintLabelToolbar";

// Standard Code 39 encoding table (uppercase A-Z, 0-9, '-', '.', space, '*') for scannable vector barcodes
const CODE39_MAP: Record<string, string> = {
  "0": "nnnwwnwnn",
  "1": "wnnwnnnnw",
  "2": "nnwwnnnnw",
  "3": "wnwwnnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwwnnwnn",
  A: "wnnnnwnnw",
  B: "nnwnnwnnw",
  C: "wnwnnwnnn",
  D: "nnnnwwnnw",
  E: "wnnnwwnnn",
  F: "nnwnwwnnn",
  G: "nnnnnwwnw",
  H: "wnnnnwwnn",
  I: "nnwnnwwnn",
  J: "nnnnwwwnn",
  K: "wnnnnnnww",
  L: "nnwnnnnww",
  M: "wnwnnnnwn",
  N: "nnnnwnnww",
  O: "wnnnwnnwn",
  P: "nnwnwnnwn",
  Q: "nnnnnnwww",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnnwnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  "*": "nwnnwnwnn",
};

function Code39Barcode({ value }: { value: string }) {
  const sanitized = value
    .toUpperCase()
    .replace(/[^A-Z0-9\-. ]/g, "");
  const encoded = `*${sanitized}*`;

  const bars: Array<{ x: number; width: number }> = [];
  let x = 0;
  const narrow = 1.6;
  const wide = 3.8;

  for (const ch of encoded) {
    const pattern = CODE39_MAP[ch] ?? CODE39_MAP["-"]!;
    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === "w" ? wide : narrow;
      if (i % 2 === 0) {
        bars.push({ x, width: w });
      }
      x += w;
    }
    x += narrow; // inter-character gap
  }

  return (
    <svg
      role="img"
      aria-label={`Barcode for ${sanitized}`}
      viewBox={`0 0 ${Math.max(x, 1)} 48`}
      className="h-12 w-full"
      preserveAspectRatio="none"
    >
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.width} height={48} fill="#061538" />
      ))}
    </svg>
  );
}

interface PackageRow {
  id: string;
  seq: number;
  label_code: string;
  description: string;
  category: string;
  weight_kg: number | null;
  length_cm: number | null;
  width_cm: number | null;
  height_cm: number | null;
  volumetric_kg: number | null;
  shelf_location: string | null;
  condition: string;
  received_at: string | null;
  inventory_items?: Array<{ id: string }>;
}

export default async function ShipmentParcelLabelsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const { id } = await params;
  const supabase = await createAdminServerSupabase();

  const { data: shipment } = await supabase
    .from("shipments")
    .select(
      "id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at, booking:bookings(ref, sender_name, sender_phone, collection_method), consignment:consignments(ref, spn_code, planned_departure), recipient:recipients(full_name, phone, whatsapp, address_line, city, region, landmark, digital_address), packages(id, seq, label_code, description, category, weight_kg, length_cm, width_cm, height_cm, volumetric_kg, shelf_location, condition, received_at, inventory_items(id))"
    )
    .eq("id", id)
    .maybeSingle();

  if (!shipment) notFound();

  const booking = Array.isArray(shipment.booking) ? shipment.booking[0] : shipment.booking;
  const consignment = Array.isArray(shipment.consignment)
    ? shipment.consignment[0]
    : shipment.consignment;
  const recipient = Array.isArray(shipment.recipient) ? shipment.recipient[0] : shipment.recipient;

  const rawPackages = ((shipment.packages ?? []) as PackageRow[])
    .slice()
    .sort((a, b) => a.seq - b.seq);

  // Fallback synthetic label when intake packages have not been split yet
  const labels: PackageRow[] =
    rawPackages.length > 0
      ? rawPackages
      : [
          {
            id: shipment.id,
            seq: 1,
            label_code: `${shipment.tracking_no}-01`,
            description: "General cargo parcel",
            category: "other",
            weight_kg: null,
            length_cm: null,
            width_cm: null,
            height_cm: null,
            volumetric_kg: null,
            shelf_location: null,
            condition: "ok",
            received_at: shipment.created_at,
          },
        ];

  const totalPieces = labels.length;
  const freightLabel =
    shipment.freight_mode === "air"
      ? "AIR FREIGHT"
      : shipment.freight_mode === "sea"
      ? "SEA FREIGHT"
      : "UK → GHANA";
  const deliveryLabel =
    shipment.delivery_method === "branch_pickup"
      ? "NSAWAM BRANCH PICKUP"
      : "GHANA DOOR DELIVERY";

  return (
    <div className="min-h-screen bg-[#EEF2F8] print:bg-white">
      <style>{`
        @media print {
          @page { size: 100mm 150mm; margin: 3mm; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <PrintLabelToolbar
        shipmentId={shipment.id}
        trackingNo={shipment.tracking_no}
        packageCount={totalPieces}
      />

      <main className="mx-auto max-w-[460px] space-y-6 p-4 print:max-w-none print:space-y-0 print:p-0">
        {labels.map((pkg, idx) => {
          const isFragile =
            pkg.category === "fragile_high_value" || pkg.category === "electronics";
          const dims =
            pkg.length_cm && pkg.width_cm && pkg.height_cm
              ? `${pkg.length_cm}×${pkg.width_cm}×${pkg.height_cm} cm`
              : "Pending measure";
          const declaredLines = pkg.inventory_items?.length ?? 0;

          return (
            <article
              key={pkg.id}
              className={`rounded-[10px] border-2 border-[#061538] bg-white text-[#061538] overflow-hidden shadow-sm print:rounded-none print:shadow-none ${
                idx < labels.length - 1 ? "print:break-after-page" : ""
              }`}
            >
              {/* 1. Brand + Freight Mode + Delivery Type Header */}
              <div className="flex items-center justify-between bg-[#061538] px-3.5 py-2.5 text-white">
                <div>
                  <p className="text-xs font-extrabold tracking-wide uppercase">
                    HAPPY MEN SHIPPING LTD.
                  </p>
                  <p className="text-[10px] text-[#D4E0F5]">
                    UK → GHANA DOOR-TO-DOOR FREIGHT
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded bg-[#B3141F] px-2 py-0.5 text-[11px] font-extrabold tracking-wider">
                    {freightLabel}
                  </span>
                  <p className="mt-0.5 text-[9px] font-semibold tracking-wider text-[#C9A24B]">
                    {deliveryLabel}
                  </p>
                </div>
              </div>

              {/* 2. Tracking Number, Piece Counter & Scannable Barcode */}
              <div className="border-b-2 border-[#061538] px-3.5 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-[#56627A]">
                      TRACKING / PARCEL CODE
                    </p>
                    <p className="font-data text-lg font-extrabold leading-tight text-[#061538]">
                      {pkg.label_code}
                    </p>
                  </div>
                  <div className="rounded border-2 border-[#061538] bg-[#FAF7F0] px-2.5 py-1 text-center">
                    <p className="text-[9px] font-bold uppercase leading-none text-[#56627A]">
                      PIECE
                    </p>
                    <p className="font-data text-base font-extrabold leading-tight">
                      {pkg.seq} OF {totalPieces}
                    </p>
                  </div>
                </div>

                <Code39Barcode value={pkg.label_code} />

                <div className="flex items-center justify-between text-[10px] font-data text-[#56627A]">
                  <span>SHIPMENT: {shipment.tracking_no}</span>
                  <span>
                    {booking?.ref ? `BOOKING: ${booking.ref}` : ""}
                  </span>
                </div>
              </div>

              {/* 3. Routing, Consignment & Ghana SPN */}
              <div className="grid grid-cols-2 border-b border-[#061538] text-[10px]">
                <div className="border-r border-[#061538] px-3 py-2">
                  <p className="font-bold uppercase text-[#56627A]">ORIGIN HUB (UK)</p>
                  <p className="font-semibold">Freeman&apos;s Yard, LU7 9HL</p>
                  <p className="font-data">+44 7414 463551</p>
                </div>
                <div className="px-3 py-2">
                  <p className="font-bold uppercase text-[#56627A]">GHANA HUB</p>
                  <p className="font-semibold">Nsawam Adoagyiri</p>
                  <p className="font-data">+233 55 612 1881</p>
                </div>
              </div>

              {/* 4. Recipient Block (Ghana Final-Mile Rider Info) */}
              <div className="border-b-2 border-[#061538] px-3.5 py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#56627A]">
                    DELIVER TO (GHANA RECIPIENT)
                  </p>
                  {recipient?.digital_address ? (
                    <span className="rounded border border-[#061538] bg-[#EEF2F8] px-1.5 py-0.5 font-data text-[10px] font-bold">
                      GPS: {recipient.digital_address}
                    </span>
                  ) : null}
                </div>
                <p className="text-base font-extrabold leading-snug">
                  {recipient?.full_name ?? "Recipient pending"}
                </p>
                <p className="font-data text-xs font-bold">
                  TEL: {recipient?.phone ?? "—"}
                  {recipient?.whatsapp && recipient.whatsapp !== recipient.phone
                    ? ` · WA: ${recipient.whatsapp}`
                    : ""}
                </p>
                <p className="text-xs leading-snug">
                  {recipient?.address_line ?? "—"}, {recipient?.city ?? "—"}
                  {recipient?.region ? `, ${recipient.region}` : ""}
                </p>
                {recipient?.landmark ? (
                  <p className="text-[11px] font-semibold text-[#0A2463]">
                    Landmark: {recipient.landmark}
                  </p>
                ) : null}
              </div>

              {/* 5. Sender & Consignment / SPN Metadata */}
              <div className="grid grid-cols-2 border-b border-[#061538] text-[10px]">
                <div className="border-r border-[#061538] px-3 py-2">
                  <p className="font-bold uppercase text-[#56627A]">SENDER (UK)</p>
                  <p className="font-semibold truncate">{booking?.sender_name ?? "—"}</p>
                  <p className="font-data">{booking?.sender_phone ?? "—"}</p>
                </div>
                <div className="px-3 py-2">
                  <p className="font-bold uppercase text-[#56627A]">CONSIGNMENT / SPN</p>
                  <p className="font-data font-semibold">
                    {consignment?.ref ?? "Unassigned"}
                  </p>
                  <p className="font-data">
                    {consignment?.spn_code
                      ? `SPN: ${consignment.spn_code}`
                      : `Intake: ${(pkg.received_at ?? shipment.created_at).slice(0, 10)}`}
                  </p>
                </div>
              </div>

              {/* 6. Package Weights, Dimensions, Shelf & Handling */}
              <div className="grid grid-cols-3 border-b border-[#061538] bg-[#FAF7F0] text-center text-[10px]">
                <div className="border-r border-[#061538] px-2 py-1.5">
                  <p className="font-bold uppercase text-[#56627A]">WEIGHT</p>
                  <p className="font-data font-bold">
                    {pkg.weight_kg ? `${pkg.weight_kg} kg` : "TBD"}
                  </p>
                </div>
                <div className="border-r border-[#061538] px-2 py-1.5">
                  <p className="font-bold uppercase text-[#56627A]">DIMENSIONS</p>
                  <p className="font-data font-bold">{dims}</p>
                </div>
                <div className="px-2 py-1.5">
                  <p className="font-bold uppercase text-[#56627A]">BAY / VOL KG</p>
                  <p className="font-data font-bold">
                    {pkg.shelf_location ?? "—"}
                    {pkg.volumetric_kg ? ` · ${pkg.volumetric_kg}kg` : ""}
                  </p>
                </div>
              </div>

              {/* 7. Contents Summary & Handling Warnings (Zero Private Prices) */}
              <div className="px-3.5 py-2 space-y-1.5 text-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold uppercase">
                    CATEGORY: {pkg.category.replace(/_/g, " ")}
                  </span>
                  {declaredLines > 0 ? (
                    <span className="font-data text-[#56627A]">
                      Inventory: {declaredLines} item line{declaredLines === 1 ? "" : "s"}
                    </span>
                  ) : null}
                </div>
                <p className="text-[11px] leading-snug text-[#0E1A33] line-clamp-2">
                  {pkg.description}
                </p>

                {isFragile ? (
                  <div className="rounded bg-[#B3141F] px-2 py-1 text-center text-[10px] font-extrabold tracking-wider text-white">
                    FRAGILE / HIGH VALUE — HANDLE WITH CARE · DO NOT STACK HEAVY CARGO
                  </div>
                ) : null}

                <div className="flex items-center justify-between border-t border-[#D8DCE6] pt-1.5 font-data text-[9px] text-[#56627A]">
                  <span>Track: happymenshipping.co.uk/track/{shipment.tracking_no}</span>
                  <span>Condition: {pkg.condition.toUpperCase()}</span>
                </div>
              </div>
            </article>
          );
        })}
      </main>
    </div>
  );
}
