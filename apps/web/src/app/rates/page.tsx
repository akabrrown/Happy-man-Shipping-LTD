import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { AlertPanel } from "@hms/ui";

export const metadata: Metadata = {
  title: "Shipping Rates",
  description:
    "How Happy Men Shipping Ltd. calculates custom UK-to-Ghana air and sea freight quotes and what is excluded.",
};

const INCLUDED = [
  "Unique HMS tracking number & live milestone updates",
  "UK warehouse intake inspection & arrival photos",
  "Standard barcode labelling & consignment loading",
  "English Shipper's Inventory record per package",
  "Door-to-door delivery option to every Ghana region",
  "Photo & signature proof of delivery at handover",
];

const EXCLUDED = [
  "Ghana-side port terminal handling & inspection fees (unless quoted)",
  "Ghana customs import duties & taxes (paid by receiver)",
  "Optional cargo insurance (unless arranged separately)",
  "Repacking, custom crating, or extra packaging materials",
  "Storage fees for uncollected held items beyond free period",
];

const PAYMENT_METHODS = [
  { label: "UK Bank Transfer", sub: "GBP (£)" },
  { label: "Ghana Bank Transfer", sub: "GHS" },
  { label: "Mobile Money", sub: "MTN MoMo · Telecel · AT" },
  { label: "Debit / Credit Card", sub: "Online via Stripe / Paystack" },
  { label: "Cash", sub: "UK & Ghana branches" },
];

export default function RatesPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 md:px-6 py-14 md:py-20">
      <span className="hms-eyebrow">Shipping Rates</span>
      <h1 className="mt-4 font-display text-4xl md:text-5xl text-[#0A2463]">
        Custom pricing tailored to your cargo
      </h1>
      <p className="mt-4 max-w-[68ch] text-base md:text-lg text-[#56627A]">
        Rather than publishing generic estimates that surprise you later, we price each shipment
        individually so you know the exact figure before handing over your goods.
      </p>

      {/* Included vs Excluded comparison matrix */}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="hms-bezel-shell">
          <div className="hms-bezel-core p-7 h-full">
            <h2 className="font-display text-2xl text-[#0A2463]">Included in your shipment</h2>
            <ul className="mt-5 space-y-3 text-sm text-[#0E1A33]">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#1E6B3A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="hms-bezel-shell">
          <div className="hms-bezel-core p-7 h-full">
            <h2 className="font-display text-2xl text-[#0A2463]">Not included by default</h2>
            <ul className="mt-5 space-y-3 text-sm text-[#0E1A33]">
              {EXCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <XCircle className="h-5 w-5 text-[#B3141F] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-[#56627A]">
              Read full details in{" "}
              <Link href="/customs-duties" className="underline font-semibold text-[#0A2463]">
                Customs &amp; Import Duties Responsibility
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Cost drivers */}
      <div className="mt-8 rounded-[1.25rem] border border-[#0A2463]/10 bg-white p-7">
        <h2 className="font-display text-2xl text-[#0A2463]">What shapes your custom quote</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-sm">
          {[
            "Freight mode (Sea vs. Air)",
            "Weight, size & box count",
            "Cargo category",
            "UK pickup vs. LU7 9HL drop-off",
            "Optional packing / procurement",
          ].map((factor) => (
            <div key={factor} className="rounded-[0.75rem] bg-[#FAF7F0] border border-[#D8DCE6] px-4 py-3 font-medium text-[#0E1A33]">
              {factor}
            </div>
          ))}
        </div>
      </div>

      {/* Accepted payments grid */}
      <div className="mt-8">
        <h2 className="font-display text-2xl text-[#0A2463] mb-4">Accepted payment methods</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PAYMENT_METHODS.map((pm) => (
            <div key={pm.label} className="rounded-[0.9rem] border border-[#0A2463]/10 bg-white p-4">
              <CreditCard className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[#0A2463]">{pm.label}</p>
              <p className="text-xs text-[#56627A] mt-0.5">{pm.sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <AlertPanel tone="info" title="Flexible payment timing">
          Depending on your service, payment can be made at drop-off/collection, before dispatch,
          on arrival in Ghana, or as a part-deposit with the remaining balance settled before delivery
          release.
        </AlertPanel>
      </div>

      <div className="mt-9">
        <Link
          href="/quote"
          className="group inline-flex min-h-[52px] items-center gap-3 rounded-full bg-[#B3141F] pl-6 pr-2 py-2 text-base font-semibold text-white shadow-[0_12px_28px_-12px_rgba(179,20,31,0.65)] hover:bg-[#8E0E17] transition-all"
        >
          <span>Request your custom quote</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  );
}
