import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { SavedAddressSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`addr-create:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many requests. Please wait a moment." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = SavedAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Check the address fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createServerSupabase();
  const { data: address, error } = await supabase
    .from("addresses")
    .insert({
      customer_id: ctx.customer.id,
      label: input.label ?? "Home pickup",
      line1: input.line1,
      line2: input.line2 ?? null,
      city: input.city,
      region: input.region ?? null,
      postcode: input.postcode ?? null,
      country: input.country,
      landmark: input.landmark ?? null,
      digital_address: input.digitalAddress ?? null,
    })
    .select("id, label, line1, line2, city, region, postcode, country, landmark, digital_address, created_at")
    .single();

  if (error || !address) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not save address." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ address }, { status: 201 });
}
