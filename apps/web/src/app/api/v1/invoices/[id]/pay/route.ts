import { NextResponse } from "next/server";
import { getServiceClient } from "@hms/database";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { provider?: "stripe" | "paystack" };
  const provider = body.provider ?? "stripe";

  const authClient = await createServerSupabase();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { data: balanceRow } = await supabase
    .from("invoice_balances")
    .select("invoice_id, currency, balance_minor")
    .eq("invoice_id", id)
    .maybeSingle();

  if (!balanceRow || balanceRow.balance_minor <= 0) {
    return NextResponse.json(
      { error: { code: "not_payable", message: "Invoice is already paid or unavailable." } },
      { status: 400 }
    );
  }

  if (provider === "stripe") {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return NextResponse.json(
        { error: { code: "gateway_unconfigured", message: "Stripe checkout is not yet configured." } },
        { status: 503 }
      );
    }
    const params = new URLSearchParams({
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"}/account/invoices?paid=1`,
      cancel_url: `${process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"}/account/pay/${id}`,
      "line_items[0][price_data][currency]": balanceRow.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(balanceRow.balance_minor),
      "line_items[0][price_data][product_data][name]": `Happy Men Shipping Invoice`,
      "line_items[0][quantity]": "1",
      "metadata[invoice_id]": id,
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    const session = (await res.json()) as { url?: string; error?: { message: string } };
    if (!res.ok || !session.url) {
      return NextResponse.json(
        { error: { code: "stripe_error", message: session.error?.message ?? "Stripe error" } },
        { status: 502 }
      );
    }
    return NextResponse.json({ checkoutUrl: session.url });
  }

  const paystackKey = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackKey) {
    return NextResponse.json(
      { error: { code: "gateway_unconfigured", message: "Paystack checkout is not yet configured." } },
      { status: 503 }
    );
  }
  const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${paystackKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: user.email ?? "customer@happymenshipping.co.uk",
      amount: balanceRow.balance_minor,
      currency: balanceRow.currency,
      metadata: { invoice_id: id },
      callback_url: `${process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"}/account/invoices?paid=1`,
    }),
  });
  const psData = (await psRes.json()) as {
    status?: boolean;
    data?: { authorization_url?: string };
    message?: string;
  };
  if (!psRes.ok || !psData.data?.authorization_url) {
    return NextResponse.json(
      { error: { code: "paystack_error", message: psData.message ?? "Paystack error" } },
      { status: 502 }
    );
  }
  return NextResponse.json({ checkoutUrl: psData.data.authorization_url });
}
