import type { Metadata } from "next";
import Link from "next/link";
import {
  Anchor,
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

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Sea freight, air freight, UK home collection, door-to-door Ghana delivery, procurement assistance, and vehicle shipping.",
};

const SERVICES = [
  {
    id: "sea-freight",
    icon: Anchor,
    title: "Sea freight shipping",
    audience: "Families, barrel senders, and commercial importers",
    detail:
      "Weekly sea container consolidations from our UK warehouse to Tema Port, covering personal barrels, cartons, furniture, and commercial pallets.",
  },
  {
    id: "air-freight",
    icon: Plane,
    title: "Air freight shipping",
    audience: "Urgent parcels, documents, and high-value electronics",
    detail:
      "Weekly London-to-Accra air freight for time-sensitive goods. Batteries, perfumes, and aerosols are subject to airline dangerous-goods rules.",
  },
  {
    id: "door-to-door",
    icon: Home,
    title: "Door-to-door delivery",
    audience: "Customers sending to any region in Ghana",
    detail:
      "End-to-end delivery from your UK location straight to your recipient's home or business anywhere in Ghana, with photo and signature proof of delivery.",
  },
  {
    id: "uk-collection",
    icon: Truck,
    title: "UK home & office collection & courier drop-off",
    audience: "Senders across England & online shoppers",
    detail:
      "Scheduled doorstep collection from your UK home or office, direct drop-off at Freeman's Yard, LU7 9HL (Mon–Sat 8am–5pm GMT/BST), or third-party UK courier and online retailer deliveries straight to our warehouse.",
  },
  {
    id: "customs-clearance",
    icon: FileCheck2,
    title: "Customs clearance assistance",
    audience: "Personal effects & commercial importers",
    detail:
      "Guidance on English Shipper's Inventories, Ghana Smart Port Note (SPN) compliance for sea freight, commercial invoices, and smooth clearance at Tema Port and Kotoka International Airport.",
  },
  {
    id: "personal-effects",
    icon: Package,
    title: "Personal effects, luggage & household goods",
    audience: "Individuals and returning residents",
    detail:
      "Clothing, footwear, non-perishable food, appliances, and household furniture packed securely for transit.",
  },
  {
    id: "commercial-b2b",
    icon: Building2,
    title: "Commercial cargo & B2B logistics",
    audience: "Traders, wholesalers, and UK–Ghana businesses",
    detail:
      "Regular commercial shipments, bulk cartons, machinery, tools, and B2B supply chain support with itemised invoices and receipts.",
  },
  {
    id: "procurement",
    icon: ShoppingBag,
    title: "Shopping, procurement & ordering on your behalf",
    audience: "Ghana-based buyers shopping from UK retailers",
    detail:
      "Send us your UK online store links or shopping list. We order on your behalf, receive deliveries at Freeman's Yard, inspect, consolidate, and ship to Ghana.",
  },
  {
    id: "consolidation",
    icon: Warehouse,
    title: "Cargo consolidation, warehousing & storage",
    audience: "Multi-order online shoppers and importers",
    detail:
      "Have multiple UK retailers or couriers deliver to our warehouse. We inspect, optionally repack, and consolidate into one tracked shipment.",
  },
  {
    id: "vehicles",
    icon: Car,
    title: "Vehicles, auto parts & port-to-port shipping",
    audience: "Auto dealers and individual vehicle buyers",
    detail:
      "Shipping for vehicles, tyres, engines, and auto parts, plus port-to-port and airport-to-airport options when preferred.",
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 grid gap-10 lg:grid-cols-12 items-start">
      <div className="lg:col-span-8">
        <p className="font-condensed text-sm text-[#56627A]">OUR SERVICES</p>
        <h1 className="mt-2 font-display text-4xl text-[#0A2463]">
          Complete UK-to-Ghana freight and logistics
        </h1>
        <p className="mt-3 text-base text-[#56627A] max-w-[68ch]">
          Whether you are sending a single parcel, a household barrel, or commercial stock, every
          shipment gets a unique tracking number and intake photos.
        </p>

        <div className="mt-6">
          <AlertPanel tone="attention" title="Packaging rule for liquids">
            All liquids, oils, toiletries, and sauces must be tightly sealed and boxed or wrapped
            before handover. Review our{" "}
            <Link href="/prohibited-items" className="underline font-semibold text-[#0A2463]">
              Prohibited &amp; Restricted Items Policy
            </Link>{" "}
            before packing.
          </AlertPanel>
        </div>

        <div className="mt-8 space-y-5">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <section
                key={service.id}
                id={service.id}
                className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 flex items-start gap-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF2F8] text-[#0A2463]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-condensed text-xs text-[#C9A24B]">{service.audience}</p>
                  <h2 className="mt-1 font-display text-2xl text-[#0A2463]">{service.title}</h2>
                  <p className="mt-2 text-sm text-[#0E1A33]">{service.detail}</p>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-[8px] border border-[#D8DCE6] bg-white p-6">
        <p className="font-condensed text-xs text-[#56627A]">CUSTOM QUOTATION</p>
        <h2 className="mt-1 font-display text-2xl text-[#0A2463]">Ready to price your cargo?</h2>
        <p className="mt-2 text-sm text-[#56627A]">
          Share your items, UK postcode, and Ghana destination. Our team replies within 4 working
          hours.
        </p>
        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            href="/quote"
            className="flex min-h-[44px] items-center justify-center rounded-[6px] bg-[#B3141F] px-4 text-sm font-semibold text-white hover:bg-[#8E0E17]"
          >
            Get a quote
          </Link>
          <Link
            href="/prohibited-items"
            className="flex min-h-[44px] items-center justify-center rounded-[6px] border border-[#D8DCE6] px-4 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            Prohibited items list
          </Link>
        </div>
      </aside>
    </div>
  );
}
