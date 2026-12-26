import type { User } from "@supabase/supabase-js";
import { getServiceClient } from "@hms/database";
import { createServerSupabase } from "@/lib/supabase-server";

export interface AuthenticatedCustomerContext {
  user: User;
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
  user: User
): Promise<AuthenticatedCustomerContext["customer"] | null> {
  try {
    const supabase = getServiceClient();
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const rawName =
      typeof meta.full_name === "string" && meta.full_name.trim().length >= 2
        ? meta.full_name.trim()
        : user.email?.split("@")[0] || "Customer";
    const rawPhone =
      typeof meta.phone === "string" && meta.phone.trim().length > 0
        ? meta.phone.trim()
        : user.phone || null;

    // 1. Ensure profile exists without clobbering staff kind
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id, kind, full_name, phone, email")
      .eq("id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      await supabase.from("profiles").insert({
        id: user.id,
        kind: "customer",
        full_name: rawName,
        phone: rawPhone,
        email: user.email ?? null,
        last_seen_at: new Date().toISOString(),
      });
    } else {
      await supabase
        .from("profiles")
        .update({
          email: user.email ?? existingProfile.email,
          last_seen_at: new Date().toISOString(),
        })
        .eq("id", user.id);
    }

    // 2. Ensure registered customer record exists for user.id
    let { data: customer } = await supabase
      .from("customers")
      .select("id, profile_id, kind, full_name, phone, email, company_name")
      .eq("profile_id", user.id)
      .maybeSingle();

    if (!customer) {
      const { data: created } = await supabase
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
      customer = created ?? null;
    }

    if (!customer) return null;

    // 3. Claim unlinked guest records matching verified email
    if (user.email && user.email_confirmed_at) {
      const { data: guestRows } = await supabase
        .from("customers")
        .select("id, phone")
        .is("profile_id", null)
        .is("anonymised_at", null)
        .ilike("email", user.email);

      if (guestRows && guestRows.length > 0) {
        const guestIds = guestRows.map((g) => g.id).filter((gid) => gid !== customer!.id);
        if (guestIds.length > 0) {
          await Promise.all([
            supabase.from("quotes").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("bookings").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("shipments").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("invoices").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("recipients").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("addresses").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("tickets").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("consents").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("terms_acceptances").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("notification_outbox").update({ customer_id: customer.id }).in("customer_id", guestIds),
            supabase.from("data_requests").update({ customer_id: customer.id }).in("customer_id", guestIds),
          ]);

          if (!customer.phone) {
            const inheritedPhone = guestRows.find((g) => Boolean(g.phone))?.phone ?? null;
            if (inheritedPhone) {
              await supabase
                .from("customers")
                .update({ phone: inheritedPhone })
                .eq("id", customer.id);
              customer = { ...customer, phone: inheritedPhone };
            }
          }

          await supabase.from("customers").delete().in("id", guestIds);
        }
      }
    }

    return customer;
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
