import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  MapPin,
  MessageCircle,
  PackageSearch,
  Plane,
  Ship,
  ShoppingBag,
  Users,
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

function progressStepForStatus(status: ShipmentStatus): number {
  switch (status) {
    case "booking_received":
      return 1;
    case "received_uk":
    case "inspected":
    case "dispatched":
    case "in_transit":
      return 2;
    case "arrived_gh":
    case "customs_clearance":
    case "ready_for_collection":
    case "out_for_delivery":
    case "delivery_failed":
    case "on_hold":
      return 3;
    case "delivered":
      return 4;
    default:
      return 1;
  }
}

function RouteProgressBar({ status }: { status: ShipmentStatus }) {
  const step = progressStepForStatus(status);
  const labels = ["Booked", "UK Hub", "Ghana", "Delivered"];
  return (
    <div className="mt-4 pt-3.5 border-t border-[#F0F2F7]">
      <div className="grid grid-cols-4 gap-2">
        {labels.map((label, idx) => {
          const active = idx + 1 <= step;
          const isCurrent = idx + 1 === step && status !== "delivered";
          return (
            <div key={label} className="space-y-1.5">
              <div
                className={`h-1 rounded-full ${
                  active
                    ? status === "delivered"
                      ? "bg-[#1E6B3A]"
                      : isCurrent
                      ? "bg-[#B3141F]"
                      : "bg-[#0A2463]"
                    : "bg-[#E9EDF5]"
                }`}
              />
              <p
                className={`text-[11px] font-medium ${
                  active ? "text-[#0E1A33]" : "text-[#8A94A6]"
                }`}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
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
  const firstName = (ctx?.customer.full_name ?? "there").trim().split(/\s+/)[0] || "there";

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
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-xl tracking-tight text-[#0A2463]">
            Incoming to you in Ghana
          </h2>
          <p className="text-xs text-[#56627A]">
            UK shipments linked to your Ghana phone number
          </p>
        </div>
        <Link
          href="/track"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A2463] hover:text-[#B3141F] transition-colors"
        >
          <span>Track another HMS code</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {incomingRows.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 max-w-[480px]">
            <p className="text-sm font-semibold text-[#0E1A33]">
              No incoming UK parcels yet
            </p>
            <p className="text-xs leading-relaxed text-[#56627A]">
              When family or suppliers in the UK book cargo to your Ghana number, it appears here automatically with live clearance and delivery updates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/track"
              className="inline-flex min-h-[38px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
            >
              Track HMS code
            </Link>
            <Link
              href="/quote"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#0A2463] px-3.5 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shop UK for me</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {incomingRows.map((s) => {
            const ModeIcon = s.freight_mode === "air" ? Plane : Ship;
            return (
              <Link
                key={s.id}
                href={`/track/${encodeURIComponent(s.tracking_no)}`}
                className="group block p-5 hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-data text-base font-semibold text-[#0A2463]">
                        {s.tracking_no}
                      </p>
                      <span className="rounded-full bg-[#FBF3DB] px-2.5 py-0.5 text-[11px] font-semibold text-[#956400]">
                        Incoming
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#4A5568]">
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
                      className="h-4 w-4 text-[#8A94A6] group-hover:translate-x-0.5 group-hover:text-[#0A2463] transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <RouteProgressBar status={s.status} />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );

  const outboundSection = (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-xl tracking-tight text-[#0A2463]">
            {region === "GH" ? "Shipments booked by you" : "Your UK-to-Ghana shipments"}
          </h2>
          <p className="text-xs text-[#56627A]">
            Live milestones, declared packages, and pre-intake booking controls
          </p>
        </div>
        <Link
          href="/book"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A2463] hover:text-[#B3141F] transition-colors"
        >
          <span>Start a booking</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 max-w-[480px]">
            <p className="text-sm font-semibold text-[#0E1A33]">
              No outbound bookings yet
            </p>
            <p className="text-xs leading-relaxed text-[#56627A]">
              Book barrels, boxes, or UK store purchases to Ghana with weekly UK departures and photo proof of delivery.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/quote"
              className="inline-flex min-h-[38px] items-center rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17] transition-colors"
            >
              Get a quote
            </Link>
            <Link
              href="/book"
              className="inline-flex min-h-[38px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-4 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
            >
              Book shipment
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {rows.map((s) => {
            const rec = Array.isArray(s.recipient) ? s.recipient[0] : s.recipient;
            const ModeIcon = s.freight_mode === "air" ? Plane : Ship;
            return (
              <Link
                key={s.id}
                href={`/account/shipments/${s.id}`}
                className="group block p-5 hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-data text-base font-semibold text-[#0A2463]">
                        {s.tracking_no}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#4A5568]">
                        <ModeIcon className="h-3 w-3" aria-hidden="true" />
                        {s.freight_mode}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#56627A]">
                      {rec ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#7A869A]" aria-hidden="true" />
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
                      className="h-4 w-4 text-[#8A94A6] group-hover:translate-x-0.5 group-hover:text-[#0A2463] transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <RouteProgressBar status={s.status} />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Clean Architectural Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#56627A]">
            {regionCfg.headline} · {regionCfg.branchName} ({regionCfg.branchHours})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {region === "GH" ? (
            <>
              <Link
                href="/track"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-4 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
              >
                <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Track parcel</span>
              </Link>
              <Link
                href="/quote"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform]"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shop UK &amp; Ship</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/quote"
                className="inline-flex min-h-[40px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-4 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
              >
                Request quote
              </Link>
              <Link
                href="/book"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform]"
              >
                <span>New booking</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Unified Horizontal Metric Strip (Zero Heavy Cards) */}
      <div className="grid grid-cols-3 rounded-[12px] border border-[#E4E7EE] bg-white divide-x divide-[#EEF1F6]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">In transit</p>
          <p className="mt-1 font-data text-2xl sm:text-3xl font-semibold tabular-nums text-[#0A2463]">
            {inTransitCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">Out in Ghana</p>
          <p className="mt-1 font-data text-2xl sm:text-3xl font-semibold tabular-nums text-[#956400]">
            {finalMileCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">Delivered</p>
          <p className="mt-1 font-data text-2xl sm:text-3xl font-semibold tabular-nums text-[#1E6B3A]">
            {deliveredCount}
          </p>
        </div>
      </div>

      {/* Compact Quick-Action Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            href: "/track",
            icon: PackageSearch,
            title: "Track a parcel",
            sub: "Enter any HMS code",
          },
          {
            href: "/account/invoices",
            icon: CreditCard,
            title: region === "GH" ? "MoMo & Invoices" : "Invoices & Pay",
            sub: region === "GH" ? "Pay GHS via Paystack" : "Stripe GBP & PDFs",
          },
          {
            href: "/account/recipients",
            icon: Users,
            title: "Ghana recipients",
            sub: "Saved contacts & GPS",
          },
          {
            href: regionCfg.whatsappHref,
            icon: MessageCircle,
            title: region === "GH" ? "Ghana WhatsApp" : "UK WhatsApp",
            sub: regionCfg.phoneDisplay,
            external: true,
          },
        ].map((tile) => {
          const Icon = tile.icon;
          const classes =
            "group flex items-center gap-3 rounded-[10px] border border-[#E4E7EE] bg-white px-4 py-3.5 hover:border-[#0A2463]/35 hover:bg-[#FAFBFD] transition-colors";
          const inner = (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F2F5FA] text-[#0A2463]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0E1A33] truncate">{tile.title}</p>
                <p className="text-[11px] text-[#56627A] truncate">{tile.sub}</p>
              </div>
            </>
          );

          return tile.external ? (
            <a
              key={tile.title}
              href={tile.href}
              target="_blank"
              rel="noopener noreferrer"
              className={classes}
            >
              {inner}
            </a>
          ) : (
            <Link key={tile.title} href={tile.href} className={classes}>
              {inner}
            </Link>
          );
        })}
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
