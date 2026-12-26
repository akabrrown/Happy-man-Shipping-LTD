import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { hashAccessToken } from "@hms/database";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { token?: string; reason?: string };
  const token = body.token ?? req.headers.get("x-quote-token");

  const supabase = await createServerSupabase();
  let quote: { id: string; status: string } | null = null;

  if (token) {
    const { data } = await supabase
      .from("quotes")
      .select("id, status")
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
      .select("id, status")
      .eq("id", id)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle();
    quote = data;
  }

  if (!quote) {
    return NextResponse.json({ error: { code: "not_found", message: "Quote not found" } }, { status: 404 });
  }
  if (quote.status !== "sent" && quote.status !== "new" && quote.status !== "in_review") {
    return NextResponse.json(
      { error: { code: "invalid_state", message: "This quote cannot be declined in its current state." } },
      { status: 409 }
    );
  }

  await supabase
    .from("quotes")
    .update({
      status: "rejected",
      decline_reason: body.reason?.trim().slice(0, 500) || null,
      follow_up_at: null,
    })
    .eq("id", quote.id);

  return NextResponse.json({ ok: true });
}
