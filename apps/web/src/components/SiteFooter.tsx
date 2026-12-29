import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ScrollReveal } from "./Motion";

const POLICY_LINKS = [
  { href: "/terms", label: "Shipping Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/cookies", label: "Cookie Notice" },
  { href: "/prohibited-items", label: "Prohibited & Restricted Items" },
  { href: "/claims", label: "Damaged / Lost Claims" },
  { href: "/refunds", label: "Refund & Cancellation" },
  { href: "/delivery-storage", label: "Delivery & Storage" },
  { href: "/customs-duties", label: "Customs & Duties" },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#061538] text-white mt-20 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C9A24B]/60 to-transparent"
      />
      <ScrollReveal className="mx-auto max-w-[1280px] px-4 md:px-6 py-16 grid gap-12 md:grid-cols-4">
        <div>
          <Link
            href="/"
            className="hms-logo-surface inline-flex items-center overflow-hidden rounded-xl bg-white px-3 py-1.5 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.45)]"
            aria-label="Happy Men Shipping Ltd. Home"
          >
            <img
              src="/logo.webp"
              alt="Happy Men Shipping Ltd."
              width={560}
              height={280}
              loading="lazy"
              decoding="async"
              className="h-11 w-auto object-contain"
            />
          </Link>
          <p className="mt-4 text-sm text-[#D8DCE6]/85 leading-relaxed">
            UK-registered. Reliable sea and air freight from the UK to every region of Ghana.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#C9A24B]/35 bg-[#C9A24B]/10 px-3 py-1 text-[11px] text-[#C9A24B] font-condensed">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mon – Sat · 08:00 – 17:00 GMT/BST</span>
          </p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">
            UK Warehouse &amp; Drop-Off
          </p>
          <p className="mt-3 flex items-start gap-2 text-sm text-[#D8DCE6]/90">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#C9A24B]" aria-hidden="true" />
            <span>Freeman&apos;s Yard, LU7 9HL, United Kingdom</span>
          </p>
          <p className="mt-2.5 flex items-center gap-2 font-data text-sm text-white">
            <Phone className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
            <a
              href="tel:+447414463551"
              className="hover:text-[#F4E6C1] hover:underline transition-colors"
            >
              +44 7414 463551
            </a>
          </p>
          <p className="mt-1 pl-6 font-data text-sm text-[#D8DCE6]/80">
            <a
              href="tel:+447344934623"
              className="hover:text-white hover:underline transition-colors"
            >
              +44 7344 934623
            </a>
          </p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">Ghana Branch</p>
          <p className="mt-3 flex items-start gap-2 text-sm text-[#D8DCE6]/90">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#C9A24B]" aria-hidden="true" />
            <span>Plot 8, 35–45 Ankwa Doboro, Nsawam Adoagyiri, Ghana</span>
          </p>
          <p className="mt-2.5 flex items-center gap-2 font-data text-sm text-white">
            <Phone className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
            <a
              href="tel:+233556121881"
              className="hover:text-[#F4E6C1] hover:underline transition-colors"
            >
              +233 55 612 1881
            </a>
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-[#D8DCE6]/80">
            <Mail className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
            <a
              href="mailto:bookings@happymenshipping.co.uk"
              className="hover:text-white hover:underline transition-colors break-all"
            >
              bookings@happymenshipping.co.uk
            </a>
          </p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">
            Policies &amp; Legal
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {POLICY_LINKS.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="inline-block text-[#D8DCE6]/80 hover:text-white underline-offset-4 hover:underline transition-[color,transform] duration-200 hover:translate-x-0.5"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </ScrollReveal>

      <div className="border-t border-white/10 pt-5 pb-24 md:pb-5 px-4 text-center text-xs text-[#D8DCE6]/70">
        <span>
          © {new Date().getFullYear()} Happy Men Shipping Ltd. All rights reserved.
        </span>
        <span aria-hidden="true" className="mx-2 text-white/30">
          ·
        </span>
        <span className="text-[#D8DCE6]/60">Powered by Codey Dev</span>
      </div>
    </footer>
  );
}
