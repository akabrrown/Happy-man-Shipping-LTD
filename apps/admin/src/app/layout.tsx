import type { Metadata } from "next";
import "./globals.css";

const THEME_INIT_SCRIPT =
  "(function(){try{var k='hms-theme';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();";

export const metadata: Metadata = {
  title: {
    default: "HMS Staff Operations",
    template: "%s | HMS Admin",
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#FAF7F0] text-[#0E1A33]">{children}</body>
    </html>
  );
}
