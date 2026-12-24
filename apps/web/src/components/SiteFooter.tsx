import Link from "next/link";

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
      <div className="mx-auto max-w-[1280px] px-4 md:px-6 py-16 grid gap-12 md:grid-cols-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center rounded-[0.85rem] bg-white px-3.5 py-2 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.45)]"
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
            UK-registered (est. 2026). Reliable sea and air freight from the UK to every region of Ghana.
          </p>
          <p className="mt-4 inline-flex items-center rounded-full border border-[#C9A24B]/35 bg-[#C9A24B]/10 px-3 py-1 text-[11px] text-[#C9A24B] font-condensed">
            Mon – Sat · 08:00 – 17:00
          </p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">UK Warehouse & Drop-Off</p>
          <p className="mt-3 text-sm text-[#D8DCE6]/90">
            Freeman&apos;s Yard, LU7 9HL, United Kingdom
          </p>
          <p className="mt-2.5 font-data text-sm text-white">+44 7414 463551</p>
          <p className="font-data text-sm text-[#D8DCE6]/80">+44 7344 934623</p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">Ghana Branch</p>
          <p className="mt-3 text-sm text-[#D8DCE6]/90">
            Plot 8, 35–45 Ankwa Doboro, Nsawam Adoagyiri, Ghana
          </p>
          <p className="mt-2.5 font-data text-sm text-white">+233 55 612 1881</p>
          <p className="mt-1 text-sm text-[#D8DCE6]/80">bookings@happymenshipping.co.uk</p>
        </div>

        <div>
          <p className="font-condensed text-xs text-[#C9A24B]">Policies & Legal</p>
          <ul className="mt-3 space-y-2 text-sm">
            {POLICY_LINKS.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="text-[#D8DCE6]/80 hover:text-white underline-offset-4 hover:underline transition-colors"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-[#D8DCE6]/70">
        © {new Date().getFullYear()} Happy Men Shipping Ltd. All rights reserved.
      </div>
    </footer>
  );
}
