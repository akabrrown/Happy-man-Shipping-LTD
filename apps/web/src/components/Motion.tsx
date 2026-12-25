"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Scroll-triggered reveal using IntersectionObserver (GPU opacity + transform only).
 * Falls back immediately if IntersectionObserver is unavailable.
 */
export function ScrollReveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`hms-scroll-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Ultra-thin brass hairline scroll progress bar pinned to the top edge of the viewport.
 */
export function ScrollProgressBar() {
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-50 h-[2px] pointer-events-none bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#0A2463] via-[#C9A24B] to-[#B3141F]"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

export interface CarouselTestimonial {
  slug: string;
  name: string;
  city: string;
  quote: string;
}

/**
 * Smooth editorial testimonial carousel with crossfade/slide transitions and pause-on-hover.
 */
export function TestimonialCarousel({ items }: { items: CarouselTestimonial[] }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative"
      aria-roledescription="carousel"
      aria-label="Customer testimonials"
    >
      <div className="hms-bezel-shell">
        <div className="hms-bezel-core relative overflow-hidden p-8 md:p-12 min-h-[200px] flex items-center">
          {items.map((t, i) => {
            const active = i === index;
            return (
              <blockquote
                key={t.slug}
                aria-hidden={!active}
                className={`transition-[opacity,transform] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? "relative opacity-100 translate-y-0"
                    : "pointer-events-none absolute inset-x-8 md:inset-x-12 opacity-0 translate-y-3"
                }`}
              >
                <p className="font-display text-xl md:text-2xl text-[#0A2463] leading-snug max-w-[58ch]">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="mt-5 text-xs font-semibold uppercase tracking-wider text-[#56627A]">
                  {t.name}
                  {t.city ? ` · ${t.city}` : ""}
                </footer>
              </blockquote>
            );
          })}
        </div>
      </div>

      {items.length > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Testimonial slides">
            {items.map((t, i) => (
              <button
                key={t.slug}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`View testimonial from ${t.name}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-[width,background-color] duration-300 cursor-pointer ${
                  i === index ? "w-7 bg-[#0A2463]" : "w-2 bg-[#0A2463]/20 hover:bg-[#0A2463]/45"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
              aria-label="Previous testimonial"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0A2463]/15 bg-white text-[#0A2463] hover:bg-[#EEF2F8] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              aria-label="Next testimonial"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0A2463]/15 bg-white text-[#0A2463] hover:bg-[#EEF2F8] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
