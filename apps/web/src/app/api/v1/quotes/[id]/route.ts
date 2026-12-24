import { NextResponse } from "next/server";
import { getServiceClient, hashAccessToken } from "@hms/database";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.headers.get("x-quote-token") ?? new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Missing quote token" } }, { status: 401 });
  }

  const supabase = getServiceClient();
  const tokenHash = hashAccessToken(token);
  const { data: quote, error } = await supabase
    .from("quotes")
    .select(
      "id, ref, contact_name, origin_city, destination_city, freight_mode, item_description, status, price_minor, currency, price_note, expires_at, sent_at"
    )
    .eq("id", id)
    .eq("access_token_hash", tokenHash)
    .maybeSingle();

  if (error || !quote) {
    return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
  }

  return NextResponse.json(quote);
}
