import { createClient } from "@supabase/supabase-js";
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

function getOptionalServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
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
    const rawName =
      typeof meta.full_name === "string" && meta.full_name.trim().length >= 2
        ? meta.full_name.trim()
        : user.email?.split("@")[0] || "Customer";
    const rawPhone =
      typeof meta.phone === "string" && meta.phone.trim().length > 0
        ? meta.phone.trim()
        : user.phone || null;

    // 1. Preferred path: RPC (migration 0004) handles provisioning + guest-record claiming.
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

    // 2. Fallback: rely on auth trigger (migration 0003) having provisioned the row.
    const { data: existingCustomer } = await supabase
      .from("customers")
      .select("id, profile_id, kind, full_name, phone, email, company_name")
      .eq("profile_id", user.id)
      .maybeSingle();
    if (existingCustomer) return existingCustomer;

    // 3. Server-only service-role fallback when migrations 0003/0004 are not yet applied.
    const admin = getOptionalServiceClient();
    if (!admin) return null;

    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id, full_name, phone, email")
      .eq("id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      await admin.from("profiles").insert({
        id: user.id,
        kind: "customer",
        full_name: rawName,
        phone: rawPhone,
        email: user.email ?? null,
        last_seen_at: new Date().toISOString(),
      });
    }

    const { data: existingAdminCust } = await admin
      .from("customers")
      .select("id, profile_id, kind, full_name, phone, email, company_name")
      .eq("profile_id", user.id)
      .maybeSingle();
    if (existingAdminCust) return existingAdminCust;

    const { data: created } = await admin
      .from("customers")
      .insert({
        profile_id: user.id,
        kind: "registered",
        full_name: existingProfile?.full_name ?? rawName,
        phone: existingProfile?.phone ?? rawPhone,
        email: user.email ?? null,
      })
      .select("id, profile_id, kind, full_name, phone, email, company_name")
      .single();

    return created ?? null;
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
