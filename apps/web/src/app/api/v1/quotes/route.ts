import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { CreateQuoteSchema } from "@hms/types";
import { generateAccessToken } from "@hms/database";
import { sendEmailViaResend } from "@hms/notifications";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp, hashIp, verifyTurnstile } from "@/lib/security";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`quote:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "rate_limited",
          message: "Too many quote requests from your connection. Please try again later or message us on WhatsApp.",
        },
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Invalid JSON request body" } },
      { status: 400 }
    );
  }

  const parsed = CreateQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Please check the highlighted fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.honeypot && input.honeypot.length > 0) {
    return NextResponse.json({ error: { code: "bot_detected", message: "Submission rejected" } }, { status: 400 });
  }

  const turnstileOk = await verifyTurnstile(input.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: { code: "bot_check_failed", message: "Please complete the verification check and try again." } },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const { raw: accessToken, hash: accessTokenHash } = generateAccessToken();

  // 1. Link to signed-in customer account if authenticated; otherwise create guest snapshot
  const authCtx = await requireAuthenticatedCustomer();
  let customerId: string | null = authCtx?.customer.id ?? null;

  if (!customerId) {
    const { data: guestCustomer, error: custErr } = await supabase
      .from("customers")
      .insert({
        kind: "guest",
        full_name: input.contactName,
        phone: input.contactPhone,
        email: input.contactEmail || null,
      })
      .select("id")
      .single();

    if (custErr || !guestCustomer) {
      return NextResponse.json(
        { error: { code: "db_error", message: "Unable to save quote request right now." } },
        { status: 500 }
      );
    }
    customerId = guestCustomer.id;
  }

  // 2. Insert quote
  const { data: quote, error: quoteErr } = await supabase
    .from("quotes")
    .insert({
      customer_id: customerId,
      contact_name: input.contactName,
      contact_phone: input.contactPhone,
      contact_email: input.contactEmail || null,
      origin_city: input.originCity,
      destination_city: input.destinationCity,
      destination_region: input.destinationRegion || null,
      freight_mode: input.freightMode,
      item_description: input.itemDescription,
      quantity: input.quantity ?? null,
      est_weight_kg: input.estWeightKg ?? null,
      est_dimensions: input.estDimensions || null,
      notes: input.notes || null,
      status: "new",
      access_token_hash: accessTokenHash,
    })
    .select("id, ref")
    .single();

  if (quoteErr || !quote) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Unable to create quote record." } },
      { status: 500 }
    );
  }

  // 3. Record shipping terms acceptance against latest published terms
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
      context: "quote",
      quote_id: quote.id,
      ip_hash: hashIp(ip),
    });
  }

  // 4. Record WhatsApp / SMS consent if opted in
  const consentRows = [];
  if (input.whatsappOptIn) {
    consentRows.push({
      customer_id: customerId,
      channel: "whatsapp",
      purpose: "service_updates",
      granted: true,
      wording_version: "v1",
      source: "quote_form",
    });
  }
  if (input.smsOptIn) {
    consentRows.push({
      customer_id: customerId,
      channel: "sms",
      purpose: "service_updates",
      granted: true,
      wording_version: "v1",
      source: "quote_form",
    });
  }
  if (consentRows.length > 0) {
    await supabase.from("consents").insert(consentRows);
  }

  // 5. Notify customer (if email provided) & Secretary alert (best-effort, non-blocking)
  if (input.contactEmail) {
    void sendEmailViaResend({
      to: input.contactEmail,
      template: "quote_submitted",
      payload: { quoteRef: quote.ref },
    });
  }
  const secretaryEmail = process.env.HMS_SECRETARY_EMAIL;
  if (secretaryEmail) {
    void sendEmailViaResend({
      to: secretaryEmail,
      template: "quote_submitted",
      payload: { quoteRef: `${quote.ref} (${input.contactName})` },
    });
  }

  return NextResponse.json(
    {
      id: quote.id,
      ref: quote.ref,
      token: accessToken,
    },
    { status: 201 }
  );
}
