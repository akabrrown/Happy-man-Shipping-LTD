import { createServerSupabase } from "@/lib/supabase-server";

export interface AuthenticatedCustomerContext {
  user: {
    id: string;
    email?: string | null;
    phone?: string | null;
    email_confirmed_at?: string | null;
    user_metadata?: Record<string, unknown> | null;
  };
  customer: {
    id: string;
    profile_id: string | null;
    kind: string;
    full_name: string;
    phone: string | null;
    email: string | null;
    company_name: string | null;
  };
}

/**
 * Ensures the signed-in Supabase user has a matching `profiles` row and
 * registered `customers` row, and claims any guest quotes/bookings/shipments
 * created earlier under the same verified email address.
 */
export async function ensureCustomerAccount(
  user: AuthenticatedCustomerContext["user"]
): Promise<AuthenticatedCustomerContext["customer"] | null> {
  try {
    const supabase = await createServerSupabase();
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const rawPhone =
      typeof meta.phone === "string" && meta.phone.trim().length > 0
        ? meta.phone.trim()
        : user.phone || null;

    // Preferred path: RPC handles provisioning + guest-record claiming.
    const { data: customerId } = await supabase.rpc("ensure_customer_account", {
      p_phone: rawPhone,
    });

    if (typeof customerId === "string" && customerId) {
      const { data: customer } = await supabase
        .from("customers")
        .select("id, profile_id, kind, full_name, phone, email, company_name")
        .eq("id", customerId)
        .maybeSingle();
      if (customer) return customer;
    }

    // Fallback: rely on the auth trigger (0003) having provisioned the row.
    const { data: customer } = await supabase
      .from("customers")
      .select("id, profile_id, kind, full_name, phone, email, company_name")
      .eq("profile_id", user.id)
      .maybeSingle();
    return customer ?? null;
  } catch {
    return null;
  }
}

export async function requireAuthenticatedCustomer(): Promise<AuthenticatedCustomerContext | null> {
  try {
    const authClient = await createServerSupabase();
    const {
      data: { user },
    } = await authClient.auth.getUser();
    if (!user) return null;

    const customer = await ensureCustomerAccount(user);
    if (!customer) return null;

    return { user, customer };
  } catch {
    return null;
  }
}
