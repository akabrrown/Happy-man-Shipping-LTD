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
  const token = body.token ?? req.headers.get("x-quote-token");

  const supabase = await createServerSupabase();
  let quote: { id: string; status: string; expires_at: string | null } | null = null;

  if (token) {
    const { data } = await supabase
      .from("quotes")
      .select("id, status, expires_at")
      .eq("id", id)
      .eq("access_token_hash", hashAccessToken(token))
      .maybeSingle();
    quote = data;
  } else {
    const ctx = await requireAuthenticatedCustomer();
    if (!ctx) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Sign in or provide quote token" } },
        { status: 401 }
      );
    }
    const { data } = await supabase
      .from("quotes")
      .select("id, status, expires_at")
      .eq("id", id)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle();
    quote = data;
  }

  if (!quote) {
    return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
  }
  if (quote.status !== "sent") {
    return NextResponse.json(
      { error: { code: "invalid_state", message: "This quote is no longer open for acceptance." } },
      { status: 409 }
    );
  }
  if (quote.expires_at && new Date(quote.expires_at).getTime() < Date.now()) {
    await supabase.from("quotes").update({ status: "expired" }).eq("id", quote.id);
    return NextResponse.json(
      { error: { code: "quote_expired", message: "This quote has expired. Please request a new quote." } },
      { status: 410 }
    );
  }

  await supabase
    .from("quotes")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", quote.id);

  return NextResponse.json({ ok: true, quoteId: quote.id, nextUrl: `/book?quoteId=${quote.id}` });
}
