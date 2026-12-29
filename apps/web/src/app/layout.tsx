import type { Metadata, Viewport } from "next";
import "./globals.css";

const THEME_INIT_SCRIPT =
  "(function(){try{var k='hms-theme';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();";
import "./splash/splash.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileActionDock } from "@/components/MobileActionDock";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { CookieBanner } from "@/components/CookieBanner";
import { ScrollProgressBar } from "@/components/Motion";
import { MobileSplashIntro } from "@/components/MobileSplashIntro";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#061538",
};

export const metadata: Metadata = {
  title: {
    default: "Happy Men Shipping Ltd. — UK to Ghana Door-to-Door Freight",
    template: "%s | Happy Men Shipping Ltd.",
  },
  description:
    "Reliable UK-to-Ghana sea freight, air freight, UK home collection, and nationwide door-to-door delivery in Ghana. Request a custom quote or track your shipment.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk"),
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Happy Men Shipping Ltd.",
    title: "Happy Men Shipping Ltd. — UK to Ghana Door-to-Door Freight",
    description:
      "Weekly UK-to-Ghana sea and air freight, UK home collection, Tema & Kotoka clearance, and delivery to every region of Ghana.",
    images: [
      {
        url: "/images/sea-freight.webp",
        width: 1344,
        height: 756,
        alt: "Happy Men Shipping Ltd. UK-to-Ghana sea and air freight cargo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Happy Men Shipping Ltd. — UK to Ghana Door-to-Door Freight",
    description:
      "Weekly UK-to-Ghana sea and air freight, UK home collection, and door-to-door delivery across Ghana.",
    images: ["/images/sea-freight.webp"],
  },
  appleWebApp: {
    capable: true,
    title: "Happy Men",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preload" as="image" href="/logo.webp" type="image/webp" />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0E1A33] pb-24 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[6px] focus:bg-[#0A2463] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <PwaRegistrar />
        <MobileSplashIntro />
        <ScrollProgressBar />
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
