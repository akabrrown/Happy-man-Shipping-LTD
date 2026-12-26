import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { hashAccessToken } from "@hms/database";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    token?: string;
    collectionMethod?: "dropoff" | "pickup";
  };

  const token = body.token ?? req.headers.get("x-guest-token");
  const supabase = await createServerSupabase();

  let booking: { id: string; status: string } | null = null;
  if (token) {
    const { data } = await supabase
      .from("bookings")
      .select("id, status")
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
      .select("id, status")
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
    .select("status")
    .eq("booking_id", booking.id)
    .maybeSingle();

  if (shipment && shipment.status !== "booking_received") {
    return NextResponse.json(
      {
        error: {
          code: "locked_after_intake",
          message: "This booking has already reached our warehouse. Contact staff to make changes.",
        },
      },
      { status: 409 }
    );
  }

  if (body.collectionMethod === "dropoff" || body.collectionMethod === "pickup") {
    await supabase
      .from("bookings")
      .update({ collection_method: body.collectionMethod })
      .eq("id", booking.id);
  }

  return NextResponse.json({ ok: true });
}
