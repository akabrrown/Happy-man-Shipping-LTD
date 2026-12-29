import type { Metadata } from "next";
import Link from "next/link";
import { HeartHandshake, Lock, ShieldCheck, Timer } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Happy Men Shipping Ltd., our UK-to-Ghana mission, vision, and four core values.",
};

const VALUES = [
  {
    title: "Reliability",
    description: "We keep our commitments and handle every shipment responsibly.",
    icon: Timer,
  },
  {
    title: "Integrity",
    description: "We communicate honestly and act promptly.",
    icon: ShieldCheck,
  },
  {
    title: "Customer Care",
    description: "We listen, respond, and make shipping straightforward.",
    icon: HeartHandshake,
  },
  {
    title: "Safety",
    description:
      "We protect and make sure goods are safe and secured throughout from picking to delivery.",
    icon: Lock,
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">ABOUT HAPPY MEN SHIPPING LTD.</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463] max-w-3xl">
        Connecting individuals, families, and businesses across the UK and Ghana.
      </h1>
      <p className="mt-4 max-w-[68ch] text-base text-[#0E1A33]">
        Happy Men Shipping Ltd. is a UK-registered shipping company focused on
        maximising the efficiency, transparency, and care of moving goods from the UK to every
        region of Ghana.
      </p>

      <div className="mt-8 hms-bezel-shell">
        <div className="hms-bezel-core overflow-hidden w-full h-[240px] sm:h-[340px] md:h-[420px] bg-[#EEF2F8]">
          <img
            src="/images/uk-warehouse.webp"
            alt="UK warehouse team inspecting and preparing shipments for Ghana"
            width={1344}
            height={756}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <p className="font-condensed text-xs text-[#C9A24B]">OUR MISSION</p>
          <p className="mt-2 text-lg font-medium text-[#0A2463]">
            To deliver goods and shipping services from the UK to Ghana safely, reliably, and
            carefully.
          </p>
        </div>
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <p className="font-condensed text-xs text-[#C9A24B]">OUR VISION</p>
          <p className="mt-2 text-lg font-medium text-[#0A2463]">
            To be a trusted shipping partner connecting individuals, communities, and businesses
            across the UK and Ghana.
          </p>
        </div>
      </div>

      <h2 className="mt-12 font-display text-2xl text-[#0A2463]">Our four core values</h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map((v) => {
          const Icon = v.icon;
          return (
            <div key={v.title} className="rounded-[8px] border border-[#D8DCE6] bg-white p-5">
              <Icon className="h-6 w-6 text-[#0A2463]" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-lg text-[#0A2463]">{v.title}</h3>
              <p className="mt-1.5 text-sm text-[#56627A]">{v.description}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-[8px] border border-[#D8DCE6] bg-[#EEF2F8] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-[#0A2463]">Need to send cargo to Ghana?</p>
          <p className="text-sm text-[#56627A]">
            UK Warehouse: Freeman&apos;s Yard, LU7 9HL · Ghana Branch: Nsawam Adoagyiri
          </p>
        </div>
        <Link
          href="/quote"
          className="rounded-[6px] bg-[#B3141F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E0E17]"
        >
          Get a quote
        </Link>
      </div>
    </div>
  );
}
