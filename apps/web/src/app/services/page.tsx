import type { Metadata } from "next";
import Link from "next/link";
import {
  Anchor,
  ArrowUpRight,
  Building2,
  Car,
  FileCheck2,
  Home,
  Package,
  Plane,
  ShoppingBag,
  Truck,
  Warehouse,
} from "lucide-react";
import { AlertPanel } from "@hms/ui";
import { ScrollReveal } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Sea freight, air freight, UK home collection, door-to-door Ghana delivery, procurement assistance, and vehicle shipping.",
};

interface ServiceItem {
  id: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean | "true" | "false" }>;
  title: string;
  tags: string;
  summary: string;
  image: string;
  imageAlt: string;
  quoteHref: string;
}

interface ServiceGroup {
  id: string;
  eyebrow: string;
  heading: string;
  items: ServiceItem[];
}

const SERVICE_GROUPS: ServiceGroup[] = [
  {
    id: "core-freight",
    eyebrow: "01 · Core Freight & Delivery",
    heading: "Weekly UK departures straight to Ghana",
    items: [
      {
        id: "sea-freight",
        icon: Anchor,
        title: "Sea freight shipping",
        tags: "Weekly · UK to Tema Port · Barrels & Pallets",
        summary:
          "Consolidated UK-to-Tema containers for household barrels, cartons, furniture, and commercial pallets.",
        image: "/images/sea-freight.webp",
        imageAlt: "Shipping container loading bay preparing UK-to-Ghana sea freight",
        quoteHref: "/quote?mode=sea",
      },
      {
        id: "air-freight",
        icon: Plane,
        title: "Air freight shipping",
        tags: "Weekly · London to Accra · Urgent Parcels",
        summary:
          "Fast London-to-Accra flights for time-sensitive parcels, documents, and approved electronics.",
        image: "/images/air-freight.webp",
        imageAlt: "Netted air cargo pallets loaded onto a wide-body freighter aircraft in the UK",
        quoteHref: "/quote?mode=air",
      },
      {
        id: "door-to-door",
        icon: Home,
        title: "Door-to-door Ghana delivery",
        tags: "All 16 Regions · Photo & Signature Proof",
        summary:
          "Direct delivery from the UK to homes and businesses anywhere in Ghana with signed proof of handover.",
        image: "/images/ghana-delivery.webp",
        imageAlt: "Delivery rider handing over a sealed parcel to a recipient in Ghana",
        quoteHref: "/quote",
      },
      {
        id: "uk-collection",
        icon: Truck,
        title: "UK home collection & drop-off",
        tags: "England Collection · LU7 9HL Mon–Sat 8am–5pm GMT/BST",
        summary:
          "Scheduled doorstep pickup across the UK, direct LU7 9HL drop-off, or third-party courier deliveries.",
        image: "/images/uk-collection.webp",
        imageAlt: "UK collection driver loading sealed export boxes into a delivery van",
        quoteHref: "/quote",
      },
    ],
  },
  {
    id: "specialist-cargo",
    eyebrow: "02 · Personal, Commercial & Specialist Cargo",
    heading: "Built for families, shoppers, traders, and dealers",
    items: [
      {
        id: "personal-effects",
        icon: Package,
        title: "Personal effects & household barrels",
        tags: "Barrels · Suitcases · Appliances & Dry Food",
        summary:
          "Secure shipping for family barrels, clothing, household goods, and non-perishable groceries.",
        image: "/images/personal-effects.webp",
        imageAlt: "Blue plastic shipping barrels and taped cardboard cartons staged in a UK hallway",
        quoteHref: "/quote?mode=sea",
      },
      {
        id: "commercial-b2b",
        icon: Building2,
        title: "Commercial cargo & B2B logistics",
        tags: "Wholesale Pallets · Bulk Cartons · Itemised Invoices",
        summary:
          "Reliable recurring stock, machinery, and wholesale shipments for UK–Ghana traders and businesses.",
        image: "/images/commercial-b2b.webp",
        imageAlt: "Shrink-wrapped wholesale export pallets stacked inside a UK freight depot",
        quoteHref: "/quote?mode=sea",
      },
      {
        id: "procurement",
        icon: ShoppingBag,
        title: "UK shopping & procurement",
        tags: "Order on Your Behalf · Inspect & Repack",
        summary:
          "Send UK retailer links — we purchase, receive at Freeman's Yard, inspect, and ship straight to Ghana.",
        image: "/images/uk-procurement.webp",
        imageAlt: "Warehouse coordinator inspecting delivered online retail parcels on a UK packing bench",
        quoteHref: "/quote",
      },
      {
        id: "vehicles",
        icon: Car,
        title: "Vehicles, auto parts & port-to-port",
        tags: "Cars · Engines & Tyres · Port or Airport Options",
        summary:
          "Dedicated handling for saloon cars, tyres, and crated auto parts with door-to-door or port-to-port options.",
        image: "/images/vehicles-parts.webp",
        imageAlt: "Export saloon car and crated auto parts staged beside shipping containers at a UK port",
        quoteHref: "/quote?mode=sea",
      },
    ],
  },
  {
    id: "warehouse-customs",
    eyebrow: "03 · Warehousing & Customs Support",
    heading: "Consolidation in Bedfordshire, clearance in Ghana",
    items: [
      {
        id: "consolidation",
        icon: Warehouse,
        title: "Consolidation, warehousing & storage",
        tags: "Freeman's Yard LU7 9HL · Multi-Parcel Combine",
        summary:
          "Combine multiple UK online orders into one tracked shipment with intake photos and optional repacking.",
        image: "/images/uk-warehouse.webp",
        imageAlt: "Organised shelving and labelled export cartons inside our UK warehouse",
        quoteHref: "/quote",
      },
      {
        id: "customs-clearance",
        icon: FileCheck2,
        title: "Customs clearance assistance",
        tags: "Tema Port · Kotoka Airport · SPN & Inventory",
        summary:
          "Clear guidance on English Shipper's Inventories, Ghana Smart Port Note (SPN), and smooth port release.",
        image: "/images/customs-clearance.webp",
        imageAlt: "Ghanaian port logistics coordinator reviewing shipping manifest documents beside containers",
        quoteHref: "/quote",
      },
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 md:px-6 py-12 md:py-16 space-y-14">
      {/* Editorial Header + Quick Category Jump Pills */}
      <header className="space-y-6">
        <div className="max-w-[740px]">
          <p className="font-condensed text-xs tracking-widest uppercase text-[#56627A]">
            Our Services
          </p>
          <h1 className="mt-2 font-display text-4xl md:text-5xl tracking-tight text-[#0A2463] text-balance">
            UK-to-Ghana freight, handled door to door
          </h1>
          <p className="mt-3 text-base text-[#56627A]">
            Every shipment — from a single parcel to a commercial pallet — includes a tracking number and UK warehouse intake photos.
          </p>
        </div>

        <nav aria-label="Service categories" className="flex flex-wrap items-center gap-2">
          {SERVICE_GROUPS.map((group) => (
            <a
              key={group.id}
              href={`#${group.id}`}
              className="inline-flex min-h-[40px] items-center rounded-full border border-[#0A2463]/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#0A2463] hover:bg-[#0A2463] hover:text-white transition-colors"
            >
              {group.eyebrow.replace(/^\d+\s*·\s*/, "")}
            </a>
          ))}
        </nav>

        <AlertPanel tone="attention" title="Packaging rule for liquids">
          All liquids, oils, toiletries, and sauces must be tightly sealed and boxed or wrapped before handover. Review our{" "}
          <Link href="/prohibited-items" className="underline font-semibold text-[#0A2463]">
            Prohibited &amp; Restricted Items Policy
          </Link>{" "}
          before packing.
        </AlertPanel>
      </header>

      {/* 3 Grouped Visual-First Photo Grids */}
      <div className="space-y-16">
        {SERVICE_GROUPS.map((group, groupIdx) => (
          <section key={group.id} id={group.id} className="scroll-mt-24 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D8DCE6] pb-4">
              <div>
                <p className="font-condensed text-xs tracking-wider uppercase text-[#C9A24B]">
                  {group.eyebrow}
                </p>
                <h2 className="mt-1 font-display text-2xl md:text-3xl text-[#0A2463]">
                  {group.heading}
                </h2>
              </div>
              <span className="font-data text-xs text-[#56627A] tabular-nums">
                {group.items.length} services
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {group.items.map((service, itemIdx) => {
                const Icon = service.icon;
                const isAboveFold = groupIdx === 0 && itemIdx < 2;
                return (
                  <ScrollReveal key={service.id} delayMs={itemIdx * 70}>
                    <article
                      id={service.id}
                      className="group h-full flex flex-col overflow-hidden rounded-[14px] border border-[#D8DCE6] bg-white shadow-[0_12px_32px_-24px_rgba(6,21,56,0.28)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-[#0A2463]/35 hover:shadow-[0_22px_44px_-22px_rgba(6,21,56,0.34)] scroll-mt-24"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#061538]">
                        <img
                          src={service.image}
                          alt={service.imageAlt}
                          width={1200}
                          height={750}
                          loading={isAboveFold ? "eager" : "lazy"}
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.03]"
                        />
                        <span className="absolute top-3.5 left-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/92 backdrop-blur-md text-[#0A2463] shadow-[0_8px_20px_-8px_rgba(6,21,56,0.45)]">
                          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                        <div className="space-y-2">
                          <p className="font-condensed text-[11px] font-semibold tracking-wider uppercase text-[#56627A]">
                            {service.tags}
                          </p>
                          <h3 className="font-display text-2xl text-[#0A2463]">
                            {service.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#0E1A33]">
                            {service.summary}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#EEF2F8]">
                          <Link
                            href={service.quoteHref}
                            className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[#B3141F] hover:text-[#8E0E17] transition-colors"
                          >
                            <span>Request quote for this service</span>
                            <ArrowUpRight
                              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    </article>
                  </ScrollReveal>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Bottom Full-Width Quotation Banner */}
      <section className="rounded-[18px] bg-[#061538] px-6 py-10 md:px-10 md:py-12 text-white shadow-[0_24px_54px_-28px_rgba(6,21,56,0.6)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-[560px]">
            <p className="font-condensed text-xs tracking-widest uppercase text-[#C9A24B]">
              Custom Quotation
            </p>
            <h2 className="mt-1.5 font-display text-3xl text-white">
              Ready to price your shipment?
            </h2>
            <p className="mt-2 text-sm text-[#D4E0F5]">
              Share your items, UK postcode, and Ghana destination — our team replies within 4 working hours.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/quote"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#B3141F] px-6 text-sm font-semibold text-white hover:bg-[#8E0E17] transition-colors"
            >
              <span>Get a custom quote</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/prohibited-items"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
            >
              Prohibited items list
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
