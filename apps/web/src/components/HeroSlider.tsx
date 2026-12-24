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
    eyebrow: "UK Warehouse Intake · Freeman's Yard, LU7 9HL",
    location: "Leighton Buzzard, UK",
    headline: "Safe, door-to-door shipping from the UK to every region in Ghana.",
    subcopy:
      "Every parcel is inspected, weighed, labelled, and photographed at intake before departing on our weekly sea and air consolidations.",
  },
  {
    src: "/images/sea-freight.webp",
    alt: "Export cartons and blue shipping barrels secured with ratchet straps inside a Happy Men Shipping Ltd. sea container",
    eyebrow: "Weekly Sea Freight · UK to Tema Port",
    location: "UK → Tema Corridor",
    headline: "Built for barrels, household goods, and commercial cargo.",
    subcopy:
      "Secure container loading with ratchet-strapped stability, Ghana Smart Port Note compliance, and full English shipper's inventory.",
  },
  {
    src: "/images/uk-collection.webp",
    alt: "Happy Men Shipping Ltd. driver collecting a taped parcel from a British residential doorstep",
    eyebrow: "UK Home & Office Collection · England",
    location: "Doorstep Pickup",
    headline: "We collect from your UK door—or receive your online orders.",
    subcopy:
      "Schedule a doorstep pickup across England, drop off at LU7 9HL, or have UK retailers deliver straight to our warehouse.",
  },
  {
    src: "/images/ghana-delivery.webp",
    alt: "Happy Men Shipping Ltd. driver handing a parcel to a smiling recipient in Accra, Ghana",
    eyebrow: "Nationwide Ghana Delivery · Proof of Delivery",
    location: "Nsawam Adoagyiri & All Regions",
    headline: "Delivered straight to your recipient's door across Ghana.",
    subcopy:
      "No port-only stress for your family. Our local Ghana branch delivers directly with photo and signature confirmation.",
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
      className="relative -mt-[76px] min-h-[680px] lg:min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#061538]"
    >
      {/* Full-bleed crossfading slide imagery */}
      <div aria-hidden="true" className="absolute inset-0 z-0">
        {SLIDES.map((slide, i) => {
          const isCurrent = i === index;
          return (
            <img
              key={slide.src}
              src={slide.src}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding={i === 0 ? "sync" : "async"}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                isCurrent ? "opacity-100 scale-[1.03]" : "opacity-0 scale-100"
              }`}
            />
          );
        })}

        {/* Editorial dark navy gradient scrim for luxury depth & WCAG AA+ text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061538]/92 via-[#061538]/68 to-[#061538]/42" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061538]/92 via-transparent to-[#061538]/55" />
      </div>

      {/* Main hero content */}
      <div className="relative z-10 flex-1 flex items-center mx-auto w-full max-w-[1280px] px-4 md:px-6 pt-[132px] pb-10">
        <div className="w-full grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 text-white">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/92 backdrop-blur-md pl-2 pr-3.5 py-1 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)]">
              <img
                src="/logo.webp"
                alt="Happy Men Shipping Ltd."
                width={560}
                height={280}
                decoding="async"
                className="h-6 w-auto object-contain"
              />
              <span className="h-3.5 w-px bg-[#0A2463]/20" aria-hidden="true" />
              <span className="font-condensed text-[11px] tracking-[0.12em] text-[#0A2463]">
                {active.location}
              </span>
            </span>

            <h1 className="mt-5 font-display text-[36px] sm:text-[46px] md:text-[58px] leading-[1.06] tracking-[-0.02em] text-white drop-shadow-[0_4px_24px_rgba(6,21,56,0.45)]">
              {active.headline}
            </h1>

            <p className="mt-5 max-w-[56ch] text-base sm:text-lg md:text-[19px] text-[#EEF2F8]/92 leading-relaxed">
              {active.subcopy}
            </p>

            {/* Factual trust micro-strip */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-semibold text-[#FAF7F0]/90">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                UK Registered (Est. 2026)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                4-hour quote response
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                Intake photos included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
                All Ghana regions
              </span>
            </div>
          </div>

          {/* Dual-intent Quick Quote / Track widget floating over full-bleed photo */}
          <div className="lg:col-span-5">
            <HeroDualWidget />
          </div>
        </div>
      </div>

      {/* Bottom glass slide control bar */}
      <div className="relative z-10 border-t border-white/12 bg-[#061538]/45 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-condensed text-[11px] tracking-[0.14em] text-[#C9A24B]">
              {String(index + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")} ·{" "}
              {active.location}
            </p>
            <p className="text-xs sm:text-sm font-medium text-white truncate">{active.eyebrow}</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Slide indicators */}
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
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isCurrent ? "w-8 bg-[#C9A24B]" : "w-2 bg-white/35 hover:bg-white/65"
                    }`}
                  />
                );
              })}
            </div>

            {/* Prev / Next arrows */}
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
