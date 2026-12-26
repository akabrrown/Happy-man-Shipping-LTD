import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { ensureCustomerAccount } from "@/lib/customer-account";
import { AccountPortalShell } from "@/components/AccountPortalShell";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  let customerName = "Customer";
  let customerEmail = "";

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect("/login");
    }

    const customer = await ensureCustomerAccount(user);
    customerName =
      customer?.full_name ||
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      user.email?.split("@")[0] ||
      "Customer";
    customerEmail = user.email ?? customer?.email ?? "";
  } catch {
    redirect("/login");
  }

  return (
    <AccountPortalShell customerName={customerName} customerEmail={customerEmail}>
      {children}
    </AccountPortalShell>
  );
}
