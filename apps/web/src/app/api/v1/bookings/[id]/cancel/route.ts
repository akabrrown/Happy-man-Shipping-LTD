import { NextResponse } from "next/server";
import { getServiceClient, hashAccessToken } from "@hms/database";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  const token = body.token ?? req.headers.get("x-guest-token");
  if (!token) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Missing booking token" } }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select("id")
    .eq("id", id)
    .eq("guest_token_hash", hashAccessToken(token))
    .maybeSingle();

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
