import { createServerSupabase } from "@/lib/supabase-server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

function verifyStripeSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, v];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
  const a = Buffer.from(parts.v1);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await req.text();
  if (!secret || !verifyStripeSignature(rawBody, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    id: string;
    type: string;
    data?: {
      object?: {
        id?: string;
        amount_total?: number;
        currency?: string;
        metadata?: { invoice_id?: string };
      };
    };
  };

  const supabase = await createServerSupabase();
  const { error: dupErr } = await supabase
    .from("webhook_events")
    .insert({ provider: "stripe", event_id: event.id, payload: event });

  if (dupErr) {
    // Idempotent duplicate delivery
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const invoiceId = obj?.metadata?.invoice_id;
    if (invoiceId && obj?.amount_total && obj.currency) {
      await supabase.from("payments").insert({
        invoice_id: invoiceId,
        method: "card",
        provider: "stripe",
        provider_ref: obj.id ?? event.id,
        provider_event_id: event.id,
        status: "succeeded",
        amount_minor: obj.amount_total,
        currency: obj.currency.toUpperCase(),
        paid_at: new Date().toISOString(),
      });
    }
  }

  await supabase
    .from("webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("provider", "stripe")
    .eq("event_id", event.id);

  return NextResponse.json({ received: true });
}
