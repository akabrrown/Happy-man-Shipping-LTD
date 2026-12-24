import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, FileText, HelpCircle, Package, Settings } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase-server";

const PORTAL_NAV = [
  { href: "/account/shipments", label: "Shipments", icon: Package },
  { href: "/account/quotes", label: "Quotes", icon: FileText },
  { href: "/account/invoices", label: "Pay", icon: CreditCard },
  { href: "/account/support", label: "Help", icon: HelpCircle },
  { href: "/account/settings", label: "Me", icon: Settings },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect("/login");
    }
  } catch {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 grid gap-8 md:grid-cols-12">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:block md:col-span-3 lg:col-span-2">
        <nav aria-label="Customer portal navigation" className="space-y-1">
          {PORTAL_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm font-semibold text-[#0E1A33] hover:bg-[#EEF2F8] hover:text-[#0A2463]"
              >
                <Icon className="h-4 w-4 text-[#0A2463]" aria-hidden="true" />
                <span className="md:hidden lg:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="md:col-span-9 lg:col-span-10">{children}</div>

      {/* Mobile Portal Bottom Tab Bar */}
      <nav
        aria-label="Mobile portal tabs"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-[#D8DCE6] bg-white md:hidden"
      >
        {PORTAL_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center py-2 text-[11px] font-semibold text-[#0A2463]"
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
