import { NextResponse } from "next/server";
import { getServiceClient, hashAccessToken } from "@hms/database";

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
  if (!token) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Missing booking token" } }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, status")
    .eq("id", id)
    .eq("guest_token_hash", hashAccessToken(token))
    .maybeSingle();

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

  if (body.collectionMethod) {
    await supabase
      .from("bookings")
      .update({ collection_method: body.collectionMethod })
      .eq("id", booking.id);
  }

  return NextResponse.json({ ok: true });
}
