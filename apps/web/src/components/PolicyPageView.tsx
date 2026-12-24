import { notFound } from "next/navigation";
import { getPublishedPolicy } from "@/lib/public-data";

const POLICY_FALLBACKS: Record<string, { title: string; body: string }> = {
  terms: {
    title: "Shipping Terms and Conditions",
    body: "Happy Men Shipping Ltd. provides air and sea freight from the UK to Ghana. Quotes are valid until their stated expiry date. Ghana-side port, customs, and import duties are payable by the receiver unless otherwise agreed in writing. All liquids must be boxed or wrapped.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "Happy Men Shipping Ltd. processes sender and recipient details under UK GDPR (Data Protection Act 2018) and the Ghana Data Protection Act, 2012 (Act 843). Government ID is collected only when required for customs clearance and stored in restricted encrypted storage.",
  },
  cookies: {
    title: "Cookie Notice",
    body: "We use strictly necessary cookies for authentication and security. Non-essential analytics cookies are enabled only after your explicit consent.",
  },
  "prohibited-items": {
    title: "Prohibited and Restricted Items Policy",
    body: "All liquids must be tightly sealed and boxed or wrapped. Hazardous materials, explosives, flammable gases, narcotics, and undeclared batteries/aerosols for air freight are prohibited.",
  },
  claims: {
    title: "Damaged or Lost Package and Claims Policy",
    body: "Inspect your packages at handover and report any damage or missing items within 48 hours with photos and your HMS tracking number.",
  },
  refunds: {
    title: "Refund and Cancellation Policy",
    body: "Bookings may be edited or cancelled prior to UK warehouse intake. Approved refunds are returned to the original payment method.",
  },
  "delivery-storage": {
    title: "Delivery, Collection and Storage Policy",
    body: "Door-to-door home delivery in Ghana is our standard service. Held or uncollected branch-pickup items may incur storage fees after the free holding period.",
  },
  "customs-duties": {
    title: "Customs and Import Duties Responsibility",
    body: "Every Ghana shipment requires an English Shipper's Inventory. Sea consignments require a valid Ghana Smart Port Note (SPN) before dispatch. Ghana customs duties are payable by the receiver unless agreed otherwise.",
  },
};

export async function PolicyPageView({ slug }: { slug: string }) {
  const fallback = POLICY_FALLBACKS[slug];
  if (!fallback) notFound();

  const dbPolicy = await getPublishedPolicy(slug);
  const title = dbPolicy?.title ?? fallback.title;
  const body = dbPolicy?.body_md ?? fallback.body;
  const version = dbPolicy?.version ?? 1;

  return (
    <article className="mx-auto max-w-[840px] px-4 py-12">
      <p className="font-condensed text-xs text-[#56627A]">
        POLICY DOCUMENT · VERSION {version}
        {dbPolicy?.published_at ? ` · PUBLISHED ${dbPolicy.published_at.slice(0, 10)}` : ""}
      </p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">{title}</h1>
      <div className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 md:p-8 space-y-4 text-sm leading-relaxed text-[#0E1A33] whitespace-pre-line">
        {body}
      </div>
    </article>
  );
}
