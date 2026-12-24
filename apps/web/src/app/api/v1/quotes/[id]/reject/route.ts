import { NextResponse } from "next/server";
import { getServiceClient, hashAccessToken } from "@hms/database";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { token?: string; reason?: string };
  const token = body.token ?? req.headers.get("x-quote-token");
  if (!token) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Missing quote token" } }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("id, status")
    .eq("id", id)
    .eq("access_token_hash", hashAccessToken(token))
    .maybeSingle();

  if (!quote) {
    return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
  }

  await supabase
    .from("quotes")
    .update({
      status: "rejected",
      decline_reason: body.reason?.slice(0, 500) ?? null,
      follow_up_at: null,
    })
    .eq("id", quote.id);

  return NextResponse.json({ ok: true });
}
