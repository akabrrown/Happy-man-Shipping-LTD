"use client";

import * as React from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { HeroDualWidget } from "./HeroDualWidget";

interface HeroSlide {
  src: string;
  alt: string;
  eyebrow: string;
  location: string;
  headline: string;
  subcopy: string;
}

const SLIDES: HeroSlide[] = [
  {
    src: "/images/uk-warehouse.webp",
    alt: "Happy Men Shipping Ltd. staff inspecting and weighing cargo barrels and export cartons in the UK warehouse",
    eyebrow: "Freeman's Yard, LU7 9HL",
    location: "Leighton Buzzard, UK",
    headline: "Door-to-door shipping from the UK to every region in Ghana.",
    subcopy:
      "We check, weigh, label, and photograph every parcel at our UK warehouse before loading it onto our weekly sea and air departures.",
  },
  {
    src: "/images/sea-freight.webp",
    alt: "Export cartons and blue shipping barrels secured with straps inside a sea container",
    eyebrow: "Weekly UK to Tema sailings",
    location: "Sea Freight",
    headline: "Weekly sea freight for barrels, furniture, and commercial cargo.",
    subcopy:
      "Every box and barrel is strapped securely for transit, backed by a clear English shipper's inventory and Ghana Smart Port Note handling.",
  },
  {
    src: "/images/uk-collection.webp",
    alt: "Driver collecting a taped parcel from a British residential doorstep",
    eyebrow: "Doorstep pickup across England",
    location: "UK Collection",
    headline: "Collected from your UK door, or drop off at our warehouse.",
    subcopy:
      "Book a home or office pickup anywhere in England, drop goods off at LU7 9HL, or have online shop orders sent straight to us.",
  },
  {
    src: "/images/ghana-delivery.webp",
    alt: "Driver handing a parcel to a smiling recipient at a home gate in Accra, Ghana",
    eyebrow: "Nsawam Adoagyiri & nationwide",
    location: "Ghana Delivery",
    headline: "Delivered straight to your recipient's door in Ghana.",
    subcopy:
      "Our Ghana branch handles final delivery across the country and records a photo and signature at handover.",
  },
];

const SLIDE_INTERVAL_MS = 6000;

export function HeroSlider() {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = SLIDES[index] ?? SLIDES[0]!;

  function goPrev() {
    setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % SLIDES.length);
  }

  return (
    <section
      aria-label="Featured shipping highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative -mt-[76px] min-h-[660px] lg:min-h-[740px] flex flex-col justify-between overflow-hidden bg-[#061538]"
    >
      {/* Full-bleed crossfading slide imagery */}
      <div aria-hidden="true" className="absolute inset-0 z-0">
        {SLIDES.map((slide, i) => {
          const isCurrent = i === index;
          return (
            <img
              key={`${slide.src}-${isCurrent ? index : "idle"}`}
              src={slide.src}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding={i === 0 ? "sync" : "async"}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isCurrent ? "opacity-100 hms-hero-zoom" : "opacity-0"
              }`}
            />
          );
        })}

        {/* Navy gradient scrim for reliable text contrast over photography */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061538]/90 via-[#061538]/65 to-[#061538]/38" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061538]/88 via-transparent to-[#061538]/50" />
      </div>

      {/* Main hero content */}
      <div className="relative z-10 flex-1 flex items-center mx-auto w-full max-w-[1280px] px-4 md:px-6 pt-[128px] pb-10">
        <div className="w-full grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 text-white">
            <h1 className="font-display text-[36px] sm:text-[46px] md:text-[56px] leading-[1.08] tracking-[-0.015em] text-white">
              <span className="hms-mask-wrap">
                <span key={`headline-${index}`} className="hms-mask-line">
                  {active.headline}
                </span>
              </span>
            </h1>

            <p
              key={`subcopy-${index}`}
              className="hms-stagger-1 mt-4 max-w-[54ch] text-base sm:text-lg text-[#EEF2F8]/92 leading-relaxed"
            >
              {active.subcopy}
            </p>

            {/* Plain factual cues */}
            <div className="hms-stagger-2 mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[#FAF7F0]/90">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                UK registered company
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                Replies within 4 working hours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                Photos taken at check-in
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                All Ghana regions
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 hms-stagger-3">
            <HeroDualWidget />
          </div>
        </div>
      </div>

      {/* Bottom slide control bar */}
      <div className="relative z-10 border-t border-white/12 bg-[#061538]/48 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6 py-3 flex items-center justify-end gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero slides">
              {SLIDES.map((s, i) => {
                const isCurrent = i === index;
                return (
                  <button
                    key={s.src}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Show slide ${i + 1}: ${s.location}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-[width,background-color] duration-300 cursor-pointer ${
                      isCurrent ? "w-7 bg-[#C9A24B]" : "w-2 bg-white/35 hover:bg-white/65"
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
