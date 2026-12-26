import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { SavedRecipientSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`recipient-edit:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many updates. Please wait a moment." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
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

  const { data: updated, error } = await supabase
    .from("recipients")
    .update({
      full_name: input.fullName,
      phone: input.phone,
      whatsapp: input.whatsapp ?? input.phone,
      address_line: input.addressLine,
      city: input.city,
      region: input.region ?? null,
      landmark: input.landmark ?? null,
      digital_address: input.digitalAddress ?? null,
    })
    .eq("id", id)
    .eq("customer_id", ctx.customer.id)
    .select("id, full_name, phone, whatsapp, address_line, city, region, landmark, digital_address, created_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not update recipient." } },
      { status: 500 }
    );
  }
  if (!updated) {
    return NextResponse.json({ error: { code: "not_found", message: "Recipient not found." } }, { status: 404 });
  }

  return NextResponse.json({ recipient: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createServerSupabase();

  const { data: existing } = await supabase
    .from("recipients")
    .select("id")
    .eq("id", id)
    .eq("customer_id", ctx.customer.id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: { code: "not_found", message: "Recipient not found." } }, { status: 404 });
  }

  const [{ count: bookingCount }, { count: shipmentCount }] = await Promise.all([
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("recipient_id", id),
    supabase.from("shipments").select("id", { count: "exact", head: true }).eq("recipient_id", id),
  ]);

  if ((bookingCount ?? 0) > 0 || (shipmentCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: {
          code: "recipient_in_use",
          message:
            "This recipient is attached to a booking or shipment record and is kept for customs/delivery audit history. You can edit their details or add a new recipient.",
        },
      },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from("recipients")
    .delete()
    .eq("id", id)
    .eq("customer_id", ctx.customer.id);

  if (error) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not delete recipient." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
