import Link from "next/link";
import { Anchor, ArrowUpRight, Briefcase, Home, MapPin, Phone, ShieldCheck, Truck, Users } from "lucide-react";
import { RouteTimeline, type RouteNode } from "@hms/ui";
import { HeroSlider } from "@/components/HeroSlider";
import { ScrollReveal, TestimonialCarousel } from "@/components/Motion";
import {
  getNextDepartures,
  getPublishedFaqs,
  getPublishedTestimonials,
} from "@/lib/public-data";

export const revalidate = 1800;

const HOME_ROUTE_NODES: RouteNode[] = [
  { id: "1", label: "Quote", place: "Online or WhatsApp", state: "completed" },
  { id: "2", label: "Hand over", place: "UK pickup or LU7 9HL", state: "completed" },
  { id: "3", label: "Sea or air", place: "Weekly UK departures", state: "completed" },
  { id: "4", label: "Customs", place: "Tema / Kotoka clearance", state: "completed" },
  { id: "5", label: "Delivery", place: "Every region in Ghana", state: "completed" },
];

export default async function HomePage() {
  const [departures, faqs, testimonials] = await Promise.all([
    getNextDepartures(),
    getPublishedFaqs(),
    getPublishedTestimonials(),
  ]);

  const nextSea = departures.find((d) => d.mode === "sea");
  const nextAir = departures.find((d) => d.mode === "air");

  return (
    <div>
      {/* 1. Full-bleed Atmospheric Slide Hero with Branded Photography & Dual-Intent Widget */}
      <HeroSlider />

      {/* 2. Sleek Midnight next-departure strip */}
      <section className="bg-[#061538] text-white py-4 px-4 md:px-6 border-y border-[#C9A24B]/25">
        <div className="mx-auto max-w-[1280px] flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <span className="inline-flex items-center gap-2 font-condensed text-xs text-[#C9A24B]">
              <span className="h-2 w-2 rounded-full bg-[#C9A24B]" aria-hidden="true" />
              Next Departures
            </span>
            <span className="font-data text-[#D8DCE6]">
              Sea: <strong className="text-white">{nextSea ? nextSea.departs_on : "Weekly sailings"}</strong>
              {nextSea?.book_by ? ` (book by ${nextSea.book_by})` : ""}
            </span>
            <span className="font-data text-[#D8DCE6]">
              Air: <strong className="text-white">{nextAir ? nextAir.departs_on : "Weekly flights"}</strong>
              {nextAir?.book_by ? ` (book by ${nextAir.book_by})` : ""}
            </span>
          </div>
          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 font-semibold text-[#C9A24B] hover:text-white transition-colors"
          >
            <span>Reserve space</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 2b. Personal vs. Commercial Split Band */}
      <section className="mx-auto max-w-[1280px] px-4 md:px-6 pt-16 md:pt-24">
        <div className="grid gap-6 md:grid-cols-2">
          <ScrollReveal>
          <Link href="/quote?mode=sea" className="hms-bezel-shell hms-card-lift group block h-full">
            <div className="hms-bezel-core p-7 md:p-8 flex items-start justify-between gap-4 h-full">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A2463]/[0.06] text-[#0A2463]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-2xl text-[#0A2463]">Individuals &amp; Families</h2>
                <p className="mt-2 text-sm text-[#56627A] leading-relaxed">
                  Sending barrels, personal effects, luggage, appliances, or UK online shopping
                  orders home to loved ones anywhere in Ghana.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FAF7F0] border border-[#0A2463]/10 text-[#0A2463] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
          </ScrollReveal>

          <ScrollReveal delayMs={90}>
          <Link href="/services#commercial-b2b" className="hms-bezel-shell hms-card-lift group block h-full">
            <div className="hms-bezel-core p-7 md:p-8 flex items-start justify-between gap-4 h-full">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C9A24B]/18 text-[#0A2463]">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-2xl text-[#0A2463]">Commercial &amp; Importers</h2>
                <p className="mt-2 text-sm text-[#56627A] leading-relaxed">
                  Bulk cartons, wholesale stock, auto parts, machinery, procurement on your behalf,
                  and itemised B2B invoices with receipts.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FAF7F0] border border-[#0A2463]/10 text-[#0A2463] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* 3. Asymmetrical Bento Core Services */}
      <section className="mx-auto max-w-[1280px] px-4 md:px-6 py-20 md:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="hms-eyebrow">Core Services</span>
            <h2 className="mt-4 font-display text-3xl md:text-4xl text-[#0A2463] tracking-[-0.015em]">
              Built for families, shoppers, and importers
            </h2>
          </div>
          <Link
            href="/services"
            className="group inline-flex items-center gap-2 rounded-full border border-[#0A2463]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2463] hover:border-[#0A2463] transition-all"
          >
            <span>View all 14 services</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Featured large Bento card */}
          <ScrollReveal className="lg:col-span-7">
          <div className="hms-bezel-shell hms-card-lift h-full">
            <div className="hms-bezel-core h-full p-5 md:p-6 flex flex-col justify-between overflow-hidden">
              <div>
                <div className="overflow-hidden rounded-[calc(1.5rem-0.75rem)] aspect-[16/9] bg-[#EEF2F8]">
                  <img
                    src="/images/sea-freight.webp"
                    alt="Export cartons and blue shipping barrels secured inside an open sea freight container"
                    width={1344}
                    height={756}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03]"
                  />
                </div>
                <div className="p-2 md:p-3">
                  <p className="mt-4 inline-flex items-center gap-1.5 font-condensed text-xs text-[#C9A24B]">
                    <Anchor className="h-3.5 w-3.5" aria-hidden="true" />
                    Weekly UK → Tema Sailings
                  </p>
                  <h3 className="mt-1.5 font-display text-3xl text-[#0A2463]">Sea freight shipping</h3>
                  <p className="mt-2.5 max-w-[52ch] text-base text-[#56627A] leading-relaxed">
                    Ideal for barrels, household goods, furniture, appliances, and commercial pallets
                    moving on our weekly UK-to-Ghana sailings with full intake photography and
                    itemised English shipper&apos;s inventory.
                  </p>
                </div>
              </div>
              <div className="px-2 md:px-3 pb-2 pt-4">
                <Link
                  href="/services#sea-freight"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#0A2463] pl-5 pr-1.5 py-1.5 text-sm font-semibold text-white hover:bg-[#061538] transition-all"
                >
                  <span>Sea freight details</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
          </ScrollReveal>

          {/* Stacked right Bento cards */}
          <div className="lg:col-span-5 grid gap-6">
            <ScrollReveal delayMs={90}>
            <div className="hms-bezel-shell hms-card-lift h-full">
              <div className="hms-bezel-core p-4 md:p-5 flex flex-col justify-between h-full">
                <div>
                  <div className="overflow-hidden rounded-[calc(1.5rem-0.85rem)] aspect-[16/9] bg-[#EEF2F8]">
                    <img
                      src="/images/ghana-delivery.webp"
                      alt="Delivery driver handing a parcel to a smiling recipient at a home gate in Ghana"
                      width={1248}
                      height={832}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03]"
                    />
                  </div>
                  <div className="px-1 pt-4">
                    <h3 className="flex items-center gap-2 text-xl font-semibold text-[#0A2463]">
                      <Home className="h-5 w-5 text-[#C9A24B]" aria-hidden="true" />
                      Door-to-door delivery
                    </h3>
                    <p className="mt-1.5 text-sm text-[#56627A] leading-relaxed">
                      Direct handover anywhere across all regions of Ghana—with signature and photo
                      proof of delivery.
                    </p>
                  </div>
                </div>
                <Link
                  href="/services#door-to-door"
                  className="mt-4 px-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B3141F] hover:underline"
                >
                  <span>Delivery coverage</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            </ScrollReveal>

            <ScrollReveal delayMs={160}>
            <div className="hms-bezel-shell hms-card-lift h-full">
              <div className="hms-bezel-core p-4 md:p-5 flex flex-col justify-between h-full">
                <div>
                  <div className="overflow-hidden rounded-[calc(1.5rem-0.85rem)] aspect-[16/9] bg-[#EEF2F8]">
                    <img
                      src="/images/uk-collection.webp"
                      alt="Delivery driver loading a taped shipping box from a UK doorstep into a cargo van"
                      width={1344}
                      height={756}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03]"
                    />
                  </div>
                  <div className="px-1 pt-4">
                    <h3 className="flex items-center gap-2 text-xl font-semibold text-[#0A2463]">
                      <Truck className="h-5 w-5 text-[#C9A24B]" aria-hidden="true" />
                      UK home &amp; office collection
                    </h3>
                    <p className="mt-1.5 text-sm text-[#56627A] leading-relaxed">
                      Doorstep collection across England, or drop off directly at Freeman&apos;s
                      Yard, LU7 9HL.
                    </p>
                  </div>
                </div>
                <Link
                  href="/services#uk-collection"
                  className="mt-4 px-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B3141F] hover:underline"
                >
                  <span>Collection &amp; drop-off</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 4. Five-node Route Architecture */}
      <section className="bg-[#EEF2F8]/80 border-y border-[#0A2463]/8 py-14 md:py-16 px-4 md:px-6">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="hms-eyebrow">The Route</span>
              <h2 className="mt-3 font-display text-2xl md:text-3xl text-[#0A2463]">
                From your door in the UK to Ghana in five clear stages
              </h2>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:underline"
            >
              <span>Full 6-step guide</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ScrollReveal className="mt-7">
          <div className="hms-bezel-shell">
            <div className="hms-bezel-core p-5 md:p-6">
              <RouteTimeline nodes={HOME_ROUTE_NODES} orientation="horizontal" variant="process" />
            </div>
          </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 4b. Inside Our Operations Photo Feature */}
      <section className="mx-auto max-w-[1280px] px-4 md:px-6 pt-20 md:pt-28">
        <div className="hms-bezel-shell">
          <div className="hms-bezel-core overflow-hidden grid lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 aspect-[16/10] bg-[#EEF2F8] overflow-hidden">
              <img
                src="/images/uk-warehouse.webp"
                alt="Warehouse staff inspecting, taping, and weighing cargo barrels and cartons at the UK facility"
                width={1344}
                height={756}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 p-8 md:p-10">
              <span className="hms-eyebrow">UK Intake Care</span>
              <h2 className="mt-4 font-display text-3xl text-[#0A2463]">
                Every parcel checked, weighed, and photographed
              </h2>
              <p className="mt-3 text-sm md:text-base text-[#56627A] leading-relaxed">
                At Freeman&apos;s Yard, LU7 9HL, our team inspects your items on arrival, applies
                unique barcode labels, and documents condition before loading onto weekly sea or air
                consignments.
              </p>
              <Link
                href="/gallery"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:underline"
              >
                <span>View operations gallery</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Branch Reassurance Block */}
      <section className="mx-auto max-w-[1280px] px-4 md:px-6 py-20 md:py-28">
        <div className="hms-bezel-shell">
          <div className="hms-bezel-core p-7 md:p-10 grid gap-10 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2.5 text-[#0A2463]">
                <MapPin className="h-5 w-5 text-[#C9A24B]" aria-hidden="true" />
                <h3 className="font-semibold text-lg">UK Warehouse</h3>
              </div>
              <p className="mt-3 text-sm text-[#0E1A33]">Freeman&apos;s Yard, LU7 9HL, United Kingdom</p>
              <p className="mt-1.5 font-data text-sm text-[#56627A]">+44 7414 463551 · +44 7344 934623</p>
              <p className="mt-1 text-xs text-[#56627A]">Open Mon–Sat, 8:00am – 5:00pm GMT/BST</p>
            </div>

            <div>
              <div className="flex items-center gap-2.5 text-[#0A2463]">
                <MapPin className="h-5 w-5 text-[#C9A24B]" aria-hidden="true" />
                <h3 className="font-semibold text-lg">Ghana Branch</h3>
              </div>
              <p className="mt-3 text-sm text-[#0E1A33]">
                Plot 8, 35–45 Ankwa Doboro, Nsawam Adoagyiri
              </p>
              <p className="mt-1.5 font-data text-sm text-[#56627A]">+233 55 612 1881</p>
              <p className="mt-1 text-xs text-[#56627A]">Open Mon–Sat, 8:00am – 5:00pm GMT</p>
            </div>

            <div>
              <div className="flex items-center gap-2.5 text-[#0A2463]">
                <ShieldCheck className="h-5 w-5 text-[#C9A24B]" aria-hidden="true" />
                <h3 className="font-semibold text-lg">Direct Support</h3>
              </div>
              <p className="mt-3 text-sm text-[#0E1A33] leading-relaxed">
                UK-registered company. Every package is photographed at intake and
                tracked with a unique HMS number.
              </p>
              <a
                href="tel:+447414463551"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:underline"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call +44 7414 463551</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Approved Testimonials Carousel (only if published in DB) */}
      {testimonials.length > 0 ? (
        <section className="mx-auto max-w-[1280px] px-4 md:px-6 pb-20 md:pb-24">
          <ScrollReveal>
            <h2 className="font-display text-3xl text-[#0A2463] mb-8">What our customers say</h2>
            <TestimonialCarousel items={testimonials} />
          </ScrollReveal>
        </section>
      ) : null}

      {/* 7. FAQ Teaser + Midnight Double-Bezel CTA */}
      <section className="mx-auto max-w-[1280px] px-4 md:px-6 pb-16 grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <span className="hms-eyebrow">Support</span>
          <h2 className="mt-4 font-display text-3xl text-[#0A2463]">Common questions</h2>
          <div className="mt-6 space-y-3">
            {faqs.slice(0, 3).map((faq) => (
              <details
                key={faq.slug}
                className="rounded-[1.1rem] border border-[#0A2463]/10 bg-white p-5 transition-colors hover:border-[#C9A24B]/60"
              >
                <summary className="cursor-pointer font-semibold text-[#0A2463]">
                  {faq.question}
                </summary>
                <p className="mt-2.5 text-sm text-[#56627A] leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
          <Link
            href="/faqs"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2463] hover:underline"
          >
            <span>Read all FAQs</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="lg:col-span-5 hms-bezel-dark-shell bg-[#0A2463]">
          <div className="hms-bezel-dark-core p-8 md:p-9 text-white">
            <p className="font-condensed text-xs text-[#C9A24B]">Ready to ship?</p>
            <h2 className="mt-3 font-display text-3xl text-white leading-tight">
              Get a custom quote in under two minutes
            </h2>
            <p className="mt-3 text-sm text-[#D8DCE6]/85 leading-relaxed">
              Tell us what you are sending and where in Ghana it is going. We respond within 4 working
              hours (Mon–Sat 8am–5pm).
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/quote"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#B3141F] pl-5 pr-1.5 py-1.5 text-sm font-semibold text-white hover:bg-[#8E0E17] transition-all"
              >
                <span>Get a quote</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
              <Link
                href="/track"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/25 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Track a parcel
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
