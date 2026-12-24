import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileActionDock } from "@/components/MobileActionDock";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { CookieBanner } from "@/components/CookieBanner";

export const metadata: Metadata = {
  title: {
    default: "Happy Men Shipping Ltd. — UK to Ghana Door-to-Door Freight",
    template: "%s | Happy Men Shipping Ltd.",
  },
  description:
    "Reliable UK-to-Ghana sea freight, air freight, UK home collection, and nationwide door-to-door delivery in Ghana. Request a custom quote or track your shipment.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0E1A33] pb-20 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[6px] focus:bg-[#0A2463] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <MobileActionDock />
        <WhatsAppFloat />
        <CookieBanner />
      </body>
    </html>
  );
}
