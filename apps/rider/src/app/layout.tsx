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

export default function RiderRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF7F0] text-[#0E1A33]">
        <RiderPwaRegistrar />
        {children}
      </body>
    </html>
  );
}
