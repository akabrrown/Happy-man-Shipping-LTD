import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { CreateBookingSchema } from "@hms/types";
import { generateAccessToken } from "@hms/database";
import { sendEmailViaResend } from "@hms/notifications";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/security";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`booking:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many booking requests. Please try again later." } },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Please check the highlighted booking fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createServerSupabase();
  const { raw: guestToken, hash: guestTokenHash } = generateAccessToken();

  // 1. Link to signed-in customer account when authenticated; otherwise create guest customer
  const authCtx = await requireAuthenticatedCustomer();
  let customerId: string | null = authCtx?.customer.id ?? null;

  if (!customerId) {
    const { data: guestCustomer, error: custErr } = await supabase
      .from("customers")
      .insert({
        kind: "guest",
        full_name: input.senderName,
        phone: input.senderPhone,
        email: input.senderEmail || null,
      })
      .select("id")
      .single();

    if (custErr || !guestCustomer) {
      return NextResponse.json({ error: { code: "db_error", message: "Could not save customer." } }, { status: 500 });
    }
    customerId = guestCustomer.id;
  }

  // 2. Pickup address if provided
  let pickupAddressId: string | null = null;
  if (input.collectionMethod === "pickup" && input.pickupAddress) {
    const { data: addr } = await supabase
      .from("addresses")
      .insert({
        customer_id: customerId,
        label: "Pickup",
        line1: input.pickupAddress.line1,
        line2: input.pickupAddress.line2 || null,
        city: input.pickupAddress.city,
        postcode: input.pickupAddress.postcode,
        country: "GB",
      })
      .select("id")
      .single();
    pickupAddressId = addr?.id ?? null;
  }

  // 3. Recipient record in Ghana (reuse owned saved recipient when recipientId is passed)
  let recipientId: string | null = null;
  if (input.recipientId && authCtx) {
    const { data: ownedRec } = await supabase
      .from("recipients")
      .select("id")
      .eq("id", input.recipientId)
      .eq("customer_id", customerId)
      .maybeSingle();
    if (ownedRec) {
      recipientId = ownedRec.id;
    }
  }

  if (!recipientId) {
    const { data: recipient, error: recErr } = await supabase
      .from("recipients")
      .insert({
        customer_id: customerId,
        full_name: input.recipientName,
        phone: input.recipientPhone,
        whatsapp: input.recipientWhatsapp || input.recipientPhone,
        address_line: input.recipientAddressLine,
        city: input.recipientCity,
        region: input.recipientRegion || null,
        landmark: input.recipientLandmark || null,
        digital_address: input.recipientDigitalAddress || null,
      })
      .select("id")
      .single();

    if (recErr || !recipient) {
      return NextResponse.json({ error: { code: "db_error", message: "Could not save recipient." } }, { status: 500 });
    }
    recipientId = recipient.id;
  }

  // 4. Booking
  const { data: booking, error: bkgErr } = await supabase
    .from("bookings")
    .insert({
      quote_id: input.quoteId ?? null,
      customer_id: customerId,
      recipient_id: recipientId,
      sender_name: input.senderName,
      sender_phone: input.senderPhone,
      sender_email: input.senderEmail || authCtx?.user.email || null,
      pickup_address_id: pickupAddressId,
      collection_method: input.collectionMethod,
      freight_mode: input.freightMode,
      status: "submitted",
      guest_token_hash: guestTokenHash,
    })
    .select("id, ref")
    .single();

  if (bkgErr || !booking) {
    return NextResponse.json({ error: { code: "db_error", message: "Could not create booking." } }, { status: 500 });
  }

  // 5. Shipment (generates HMS tracking_no automatically via DB default)
  const { data: shipment, error: shipErr } = await supabase
    .from("shipments")
    .insert({
      booking_id: booking.id,
      customer_id: customerId,
      recipient_id: recipientId,
      freight_mode: input.freightMode,
      delivery_method: input.deliveryMethod,
      status: "booking_received",
    })
    .select("id, tracking_no")
    .single();

  if (shipErr || !shipment) {
    return NextResponse.json({ error: { code: "db_error", message: "Could not create shipment." } }, { status: 500 });
  }

  // 6. Initial package + shipper's inventory items
  const { data: pkg } = await supabase
    .from("packages")
    .insert({
      shipment_id: shipment.id,
      seq: 1,
      label_code: `${shipment.tracking_no}-01`,
      description: input.packageDescription,
      category: input.packageCategory,
    })
    .select("id")
    .single();

  if (pkg && input.inventoryItems.length > 0) {
    await supabase.from("inventory_items").insert(
      input.inventoryItems.map((item) => ({
        package_id: pkg.id,
        description: item.description,
        quantity: item.quantity,
        unit_value_minor: item.unitValueMinor ?? null,
        currency: item.currency ?? "GBP",
        condition: item.condition ?? "used",
      }))
    );
  }

  // 7. Record terms acceptance & consents
  const { data: terms } = await supabase
    .from("policy_versions")
    .select("id")
    .eq("slug", "terms")
    .eq("status", "published")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (terms?.id) {
    await supabase.from("terms_acceptances").insert({
      customer_id: customerId,
      policy_version_id: terms.id,
      context: "booking",
      booking_id: booking.id,
      ip_hash: hashIp(ip),
    });
  }

  if (input.whatsappOptIn) {
    await supabase.from("consents").insert({
      customer_id: customerId,
      channel: "whatsapp",
      purpose: "service_updates",
      granted: true,
      wording_version: "v1",
      source: "booking_form",
    });
  }
  if (input.smsOptIn) {
    await supabase.from("consents").insert({
      customer_id: customerId,
      channel: "sms",
      purpose: "service_updates",
      granted: true,
      wording_version: "v1",
      source: "booking_form",
    });
  }

  if (input.quoteId) {
    await supabase
      .from("quotes")
      .update({ status: "converted" })
      .eq("id", input.quoteId)
      .eq("customer_id", customerId);
  }

  if (input.senderEmail) {
    void sendEmailViaResend({
      to: input.senderEmail,
      template: "booking_confirmed",
      payload: { trackingNo: shipment.tracking_no },
    });
  }

  return NextResponse.json(
    {
      bookingId: booking.id,
      bookingRef: booking.ref,
      shipmentId: shipment.id,
      trackingNo: shipment.tracking_no,
      guestLink: `/b/${booking.id}?access=${encodeURIComponent(guestToken)}`,
    },
    { status: 201 }
  );
}
