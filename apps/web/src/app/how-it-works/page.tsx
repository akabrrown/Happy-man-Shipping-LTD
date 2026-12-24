import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Step-by-step guide to shipping from the UK to Ghana with Happy Men Shipping Ltd.",
};

const SIX_STEPS = [
  {
    step: "01",
    title: "Get a quote",
    youDo: "Tell us what you are sending, your UK town, and your Ghana destination.",
    weDo: "Our team reviews your request and sends a clear custom quote with an expiry date.",
  },
  {
    step: "02",
    title: "Book online",
    youDo: "Accept your quote or book directly as a guest or registered customer.",
    weDo: "We confirm your booking, issue your unique HMS tracking number, and schedule collection if requested.",
  },
  {
    step: "03",
    title: "Collection or drop-off",
    youDo: "Hand over your boxed/wrapped goods at home or drop off at Freeman's Yard, LU7 9HL.",
    weDo: "We photograph each package at UK intake, apply barcode labels, and record condition.",
  },
  {
    step: "04",
    title: "Shipper's inventory",
    youDo: "List the contents, quantities, and values of each box (or confirm with our staff at intake).",
    weDo: "We prepare the English Shipper's Inventory and Ghana Smart Port Note (SPN) for sea consignments.",
  },
  {
    step: "05",
    title: "Pay securely",
    youDo: "Pay online by card or Mobile Money, or by UK/Ghana bank transfer or cash.",
    weDo: "We issue a numbered PDF invoice and receipt, and track any part-payment balance.",
  },
  {
    step: "06",
    title: "Track and receive",
    youDo: "Follow live milestones online or via WhatsApp/SMS/email alerts.",
    weDo: "Our Ghana branch checks in your cargo and our rider delivers to your recipient's door with photo and signature proof.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">HOW IT WORKS</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">
        Six clear steps from UK collection to Ghana delivery
      </h1>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {SIX_STEPS.map((item) => (
          <div key={item.step} className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
            <span className="font-data text-sm text-[#C9A24B]">STEP {item.step}</span>
            <h2 className="mt-1 font-display text-2xl text-[#0A2463]">{item.title}</h2>
            <div className="mt-4 space-y-2 text-sm">
              <p>
                <span className="font-semibold text-[#0A2463]">What you do: </span>
                <span className="text-[#0E1A33]">{item.youDo}</span>
              </p>
              <p>
                <span className="font-semibold text-[#0A2463]">What we do: </span>
                <span className="text-[#56627A]">{item.weDo}</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-[8px] border border-[#D8DCE6] bg-[#EEF2F8] p-6">
        <h2 className="font-display text-xl text-[#0A2463]">What to have ready before booking</h2>
        <ul className="mt-3 list-disc pl-5 text-sm text-[#0E1A33] space-y-1">
          <li>Itemised list of contents with quantities and approximate values (for the Shipper&apos;s Inventory).</li>
          <li>Recipient&apos;s full name, Ghana phone/WhatsApp number, delivery address, and nearest landmark.</li>
          <li>Optional photos of your boxes or purchase invoices for commercial/procurement items.</li>
        </ul>
        <div className="mt-5">
          <Link
            href="/quote"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[#B3141F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E0E17]"
          >
            Start with a quote
          </Link>
        </div>
      </div>
    </div>
  );
}
