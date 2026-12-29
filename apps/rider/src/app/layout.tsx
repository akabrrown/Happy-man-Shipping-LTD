import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RiderPwaRegistrar } from "@/components/RiderPwaControls";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#061538",
};

export const metadata: Metadata = {
  title: "HMS Rider",
  description: "Happy Men Shipping Ghana Delivery Rider App",
  appleWebApp: {
    capable: true,
    title: "HMS Rider",
    statusBarStyle: "black-translucent",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('hms-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RiderRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#FAF7F0] text-[#0E1A33]">
        <RiderPwaRegistrar />
        {children}
      </body>
    </html>
  );
}
