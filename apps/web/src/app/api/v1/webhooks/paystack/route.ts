import { createServerSupabase } from "@/lib/supabase-server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const rawBody = await req.text();
  const sig = req.headers.get("x-paystack-signature");

  if (!secret || !sig) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Signature mismatch" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    event: string;
    data?: {
      id?: number | string;
      reference?: string;
      amount?: number;
      currency?: string;
      channel?: string;
      metadata?: { invoice_id?: string };
    };
  };

  const eventId = String(event.data?.id ?? event.data?.reference ?? "");
  if (!eventId) return NextResponse.json({ received: true });

  const supabase = await createServerSupabase();
  const { error: dupErr } = await supabase
    .from("webhook_events")
    .insert({ provider: "paystack", event_id: eventId, payload: event });
  if (dupErr) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (event.event === "charge.success" && event.data?.metadata?.invoice_id) {
    await supabase.from("payments").insert({
      invoice_id: event.data.metadata.invoice_id,
      method: event.data.channel === "mobile_money" ? "mobile_money" : "card",
      provider: "paystack",
      provider_ref: event.data.reference ?? eventId,
      provider_event_id: eventId,
      status: "succeeded",
      amount_minor: event.data.amount ?? 0,
      currency: (event.data.currency ?? "GHS").toUpperCase(),
      paid_at: new Date().toISOString(),
    });
  }

  await supabase
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("provider", "paystack")
    .eq("event_id", eventId);

  return NextResponse.json({ received: true });
}
