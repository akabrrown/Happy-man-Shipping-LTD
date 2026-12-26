import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { SavedRecipientSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  const { data: recipients, error } = await supabase
    .from("recipients")
    .select("id, full_name, phone, whatsapp, address_line, city, region, landmark, digital_address, created_at")
    .eq("customer_id", ctx.customer.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not load saved recipients." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ recipients: recipients ?? [] });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`recipient-create:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many recipient updates. Try again shortly." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = SavedRecipientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Check the highlighted recipient fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createServerSupabase();
  const { data: recipient, error } = await supabase
    .from("recipients")
    .insert({
      customer_id: ctx.customer.id,
      full_name: input.fullName,
      phone: input.phone,
      whatsapp: input.whatsapp ?? input.phone,
      address_line: input.addressLine,
      city: input.city,
      region: input.region ?? null,
      landmark: input.landmark ?? null,
      digital_address: input.digitalAddress ?? null,
    })
    .select("id, full_name, phone, whatsapp, address_line, city, region, landmark, digital_address, created_at")
    .single();

  if (error || !recipient) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not save Ghana recipient." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ recipient }, { status: 201 });
}
