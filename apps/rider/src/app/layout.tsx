import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HMS Rider",
  description: "Happy Men Shipping Ghana Delivery Rider App",
};

export default function RiderRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF7F0] text-[#0E1A33]">{children}</body>
    </html>
  );
}
