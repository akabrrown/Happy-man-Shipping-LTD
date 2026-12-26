import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createServerSupabase();

  const [{ data: invoice }, { data: balanceRow }] = await Promise.all([
    supabase
      .from("invoices")
      .select(
        "id, number, currency, status, subtotal_minor, discount_minor, total_minor, payment_rule, due_at, issued_at, customer_id, shipment:shipments(id, tracking_no), invoice_lines(id, description, quantity, unit_minor, amount_minor)"
      )
      .eq("id", id)
      .eq("customer_id", ctx.customer.id)
      .neq("status", "draft")
      .maybeSingle(),
    supabase
      .from("invoice_balances")
      .select("invoice_id, customer_id, currency, total_minor, paid_minor, balance_minor")
      .eq("invoice_id", id)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle(),
  ]);

  if (!invoice) {
    return NextResponse.json({ error: { code: "not_found", message: "Invoice not found." } }, { status: 404 });
  }

  return NextResponse.json({
    invoice: {
      ...invoice,
      paid_minor: balanceRow?.paid_minor ?? 0,
      balance_minor: balanceRow?.balance_minor ?? invoice.total_minor,
    },
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { provider?: "stripe" | "paystack" };
  const provider = body.provider === "paystack" ? "paystack" : "stripe";

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  // Strict server-side ownership verification against IDOR
  const { data: balanceRow } = await supabase
    .from("invoice_balances")
    .select("invoice_id, customer_id, currency, balance_minor")
    .eq("invoice_id", id)
    .eq("customer_id", ctx.customer.id)
    .maybeSingle();

  if (!balanceRow) {
    return NextResponse.json(
      { error: { code: "not_found", message: "Invoice not found for your account." } },
      { status: 404 }
    );
  }

  if (balanceRow.balance_minor <= 0) {
    return NextResponse.json(
      { error: { code: "not_payable", message: "Invoice is already paid in full." } },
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
      "line_items[0][price_data][product_data][name]": "Happy Men Shipping Invoice",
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
      email: ctx.user.email ?? ctx.customer.email ?? "customer@happymenshipping.co.uk",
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
