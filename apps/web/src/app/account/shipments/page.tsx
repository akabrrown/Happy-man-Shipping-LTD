import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  MapPin,
  MessageCircle,
  PackageCheck,
  Plane,
  Ship,
  ShoppingBag,
} from "lucide-react";
import { inferCustomerRegion, type ShipmentStatus } from "@hms/types";
import { StatusChip } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { buildPhoneMatchVariants, getPortalRegionConfig } from "@/lib/customer-region";

interface OutboundShipmentRow {
  id: string;
  tracking_no: string;
  status: ShipmentStatus;
  freight_mode: string;
  delivery_method: string;
  estimated_arrival: string | null;
  created_at: string;
  recipient:
    | { full_name: string; city: string; region: string | null }
    | Array<{ full_name: string; city: string; region: string | null }>
    | null;
}

interface IncomingShipmentRow {
  id: string;
  tracking_no: string;
  status: ShipmentStatus;
  freight_mode: string;
  delivery_method: string;
  estimated_arrival: string | null;
  created_at: string;
}

async function fetchIncomingShipmentsByPhone(
  phone: string | null | undefined,
  excludeCustomerId: string
): Promise<IncomingShipmentRow[]> {
  const variants = buildPhoneMatchVariants(phone);
  if (variants.length === 0) return [];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return [];

  try {
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: matchingRecipients } = await admin
      .from("recipients")
      .select("id")
      .in("phone", variants)
      .neq("customer_id", excludeCustomerId);

    const recIds = (matchingRecipients ?? []).map((r) => r.id);
    if (recIds.length === 0) return [];

    // Select only public-safe milestone/tracking columns (never sender billing or private UK address)
    const { data: incoming } = await admin
      .from("shipments")
      .select("id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at")
      .in("recipient_id", recIds)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(20);

    return (incoming ?? []) as IncomingShipmentRow[];
  } catch {
    return [];
  }
}

export default async function AccountShipmentsPage() {
  const [supabase, ctx] = await Promise.all([
    createServerSupabase(),
    requireAuthenticatedCustomer(),
  ]);

  const explicitRegion =
    typeof ctx?.user.user_metadata?.preferred_region === "string"
      ? ctx.user.user_metadata.preferred_region
      : null;
  const region = inferCustomerRegion(ctx?.customer.phone ?? ctx?.user.phone, explicitRegion);
  const regionCfg = getPortalRegionConfig(region);

  const [{ data: shipments }, incomingRows] = await Promise.all([
    supabase
      .from("shipments")
      .select(
        "id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at, recipient:recipients(full_name, city, region)"
      )
      .order("created_at", { ascending: false }),
    ctx
      ? fetchIncomingShipmentsByPhone(ctx.customer.phone ?? ctx.user.phone, ctx.customer.id)
      : Promise.resolve([]),
  ]);

  const rows = (shipments ?? []) as OutboundShipmentRow[];
  const combinedCountRows = [...rows, ...incomingRows];
  const inTransitCount = combinedCountRows.filter(
    (s) => !["delivered", "cancelled", "ready_for_collection", "out_for_delivery"].includes(s.status)
  ).length;
  const finalMileCount = combinedCountRows.filter((s) =>
    ["ready_for_collection", "out_for_delivery"].includes(s.status)
  ).length;
  const deliveredCount = combinedCountRows.filter((s) => s.status === "delivered").length;

  const incomingSection = (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-[#0A2463]" aria-hidden="true" />
          <h2 className="font-display text-xl text-[#0A2463]">
            Incoming to you in Ghana ({incomingRows.length})
          </h2>
        </div>
        <Link
          href="/track"
          className="text-xs font-semibold underline text-[#0A2463] hover:text-[#B3141F]"
        >
          Track another HMS number
        </Link>
      </div>

      {incomingRows.length === 0 ? (
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-3">
          <p className="text-sm font-semibold text-[#0A2463]">
            No incoming UK shipments matched to your Ghana phone yet
          </p>
          <p className="text-xs text-[#56627A]">
            When a sender in the UK books a parcel to your Ghana number, it appears here automatically. You can also track any shipment directly or ask us to buy from UK stores for you.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/track"
              className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538]"
            >
              Track by HMS number
            </Link>
            <Link
              href="/quote"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17]"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shop UK &amp; ship to Ghana</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {incomingRows.map((s) => {
            const ModeIcon = s.freight_mode === "air" ? Plane : Ship;
            return (
              <Link
                key={s.id}
                href={`/track/${encodeURIComponent(s.tracking_no)}`}
                className="group block rounded-[12px] border border-[#0A2463]/20 bg-white p-5 transition-all duration-200 hover:border-[#0A2463] hover:shadow-[0_12px_28px_-18px_rgba(6,21,56,0.25)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-data text-lg font-semibold text-[#0A2463]">
                        {s.tracking_no}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C9A24B]/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0E1A33]">
                        Incoming
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0A2463]">
                        <ModeIcon className="h-3 w-3" aria-hidden="true" />
                        {s.freight_mode}
                      </span>
                    </div>
                    <p className="text-xs text-[#56627A]">
                      {s.delivery_method === "home_delivery"
                        ? "Door delivery in Ghana"
                        : "Nsawam Adoagyiri branch pickup"}
                      {s.estimated_arrival ? ` · Est. arrival ${s.estimated_arrival}` : ""}
                    </p>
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
    </section>
  );

  const outboundSection = (
    <section className="space-y-3">
      {region === "GH" || incomingRows.length > 0 ? (
        <h2 className="font-display text-xl text-[#0A2463]">
          Booked by you ({rows.length})
        </h2>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-display text-xl text-[#0A2463]">
            No outbound shipments booked yet
          </p>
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
          {rows.map((s) => {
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
                      <p className="font-data text-lg font-semibold text-[#0A2463]">
                        {s.tracking_no}
                      </p>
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
    </section>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
            {regionCfg.badge}
          </p>
          <h1 className="font-display text-3xl text-[#0A2463]">Your shipments</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {region === "GH" ? (
            <>
              <Link
                href="/track"
                className="inline-flex min-h-[42px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-4 py-2 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8] transition-colors"
              >
                Track parcel
              </Link>
              <Link
                href="/quote"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E0E17] transition-colors"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>UK Shopping Quote</span>
              </Link>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>

      {/* Local UK / Ghana Branch Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#0A2463]/12 bg-[#EEF2F8]/65 px-4 py-3 text-xs text-[#0E1A33]">
        <div>
          <span className="font-semibold text-[#0A2463]">{regionCfg.branchName}:</span>{" "}
          {regionCfg.branchAddress} · <span className="text-[#56627A]">{regionCfg.branchHours}</span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={regionCfg.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#1E6B3A] hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{regionCfg.phoneDisplay}</span>
          </a>
          <Link
            href="/account/settings"
            className="underline text-[#56627A] hover:text-[#0A2463]"
          >
            Switch region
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

      {region === "GH" ? (
        <>
          {incomingSection}
          {outboundSection}
        </>
      ) : (
        <>
          {outboundSection}
          {incomingRows.length > 0 ? incomingSection : null}
        </>
      )}
    </div>
  );
}
