import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { hashAccessToken } from "@hms/database";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.headers.get("x-quote-token") ?? new URL(req.url).searchParams.get("token");

  const supabase = await createServerSupabase();
  const selectCols =
    "id, ref, contact_name, contact_phone, contact_email, origin_city, destination_city, destination_region, freight_mode, item_description, status, price_minor, currency, price_note, expires_at, sent_at";

  if (token) {
    const tokenHash = hashAccessToken(token);
    const { data: quote, error } = await supabase
      .from("quotes")
      .select(selectCols)
      .eq("id", id)
      .eq("access_token_hash", tokenHash)
      .maybeSingle();

    if (error || !quote) {
      return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
    }
    return NextResponse.json(quote);
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Missing quote token" } }, { status: 401 });
  }

  const { data: quote, error } = await supabase
    .from("quotes")
    .select(selectCols)
    .eq("id", id)
    .eq("customer_id", ctx.customer.id)
    .maybeSingle();

  if (error || !quote) {
    return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
  }

  return NextResponse.json(quote);
}
