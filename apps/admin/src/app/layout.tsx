import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "HMS Staff Operations",
    template: "%s | HMS Admin",
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF7F0] text-[#0E1A33]">{children}</body>
    </html>
  );
}
