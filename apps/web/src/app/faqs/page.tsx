import type { Metadata } from "next";
import { FaqAccordion } from "@/components/FaqAccordion";
import { getPublishedFaqs } from "@/lib/public-data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "FAQs",
  description: "Frequently asked questions about shipping from the UK to Ghana with Happy Men Shipping.",
};

export default async function FaqsPage() {
  const faqs = await getPublishedFaqs();

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">FREQUENTLY ASKED QUESTIONS</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">Answers before you ship</h1>
      <FaqAccordion faqs={faqs} />
    </div>
  );
}
