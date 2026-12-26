import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { hashAccessToken } from "@hms/database";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  const token = body.token ?? req.headers.get("x-guest-token");

  const supabase = await createServerSupabase();
  let booking: { id: string } | null = null;

  if (token) {
    const { data } = await supabase
      .from("bookings")
      .select("id")
      .eq("id", id)
      .eq("guest_token_hash", hashAccessToken(token))
      .maybeSingle();
    booking = data;
  } else {
    const ctx = await requireAuthenticatedCustomer();
    if (!ctx) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Sign in or provide booking token" } },
        { status: 401 }
      );
    }
    const { data } = await supabase
      .from("bookings")
      .select("id")
      .eq("id", id)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle();
    booking = data;
  }

  if (!booking) {
    return NextResponse.json({ error: { code: "not_found", message: "Booking not found" } }, { status: 404 });
  }

  const { data: shipment } = await supabase
    .from("shipments")
    .select("id, status")
    .eq("booking_id", booking.id)
    .maybeSingle();

  if (shipment && shipment.status !== "booking_received") {
    return NextResponse.json(
      { error: { code: "cannot_cancel", message: "Cannot cancel after UK warehouse intake." } },
      { status: 409 }
    );
  }

  await supabase.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);
  if (shipment) {
    await supabase.from("shipments").update({ status: "cancelled" }).eq("id", shipment.id);
  }

  return NextResponse.json({ ok: true });
}
