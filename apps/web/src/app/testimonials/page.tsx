import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedTestimonials } from "@/lib/public-data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Customer Testimonials",
  description: "Verified customer feedback for Happy Men Shipping Ltd.",
};

export default async function TestimonialsPage() {
  const testimonials = await getPublishedTestimonials();

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">CUSTOMER FEEDBACK</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">Testimonials</h1>

      {testimonials.length === 0 ? (
        <div className="mt-8 rounded-[8px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-semibold text-[#0A2463]">
            Verified customer reviews are published here once approved.
          </p>
          <p className="mt-2 text-sm text-[#56627A]">
            We only display real, manager-approved customer feedback—never invented ratings. Ready
            to send your first shipment?
          </p>
          <Link
            href="/quote"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[#B3141F] px-5 text-sm font-semibold text-white"
          >
            Get a quote
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <blockquote
              key={t.slug}
              className="rounded-[8px] border border-[#D8DCE6] bg-white p-6"
            >
              <p className="text-sm text-[#0E1A33]">&ldquo;{t.quote}&rdquo;</p>
              <footer className="mt-4 text-xs font-semibold text-[#56627A]">
                {t.name}
                {t.city ? ` · ${t.city}` : ""}
              </footer>
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}
