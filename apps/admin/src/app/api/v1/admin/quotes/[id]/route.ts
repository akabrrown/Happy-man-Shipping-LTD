import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";
import { NextResponse } from "next/server";
import { generateAccessToken } from "@hms/database";
import { PriceQuoteSchema } from "@hms/types";
import { sendEmailViaResend } from "@hms/notifications";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "support"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Not permitted" } }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = PriceQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "validation_failed", fields: parsed.error.flatten().fieldErrors } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { raw: accessToken, hash: accessTokenHash } = generateAccessToken();

  const { data: quote, error } = await supabase
    .from("quotes")
    .update({
      owner_id: ctx.userId,
      price_minor: parsed.data.priceMinor,
      currency: parsed.data.currency,
      price_note: parsed.data.priceNote ?? null,
      expires_at: parsed.data.expiresAt,
      follow_up_at: parsed.data.followUpAt ?? null,
      status: "sent",
      sent_at: new Date().toISOString(),
      access_token_hash: accessTokenHash,
    })
    .eq("id", id)
    .select("id, ref, contact_email")
    .single();

  if (error || !quote) {
    return NextResponse.json({ error: { code: "db_error", message: "Could not update quote" } }, { status: 500 });
  }

  const quoteUrl = `${process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk"}/quote/${quote.id}?access=${encodeURIComponent(accessToken)}`;
  if (quote.contact_email) {
    void sendEmailViaResend({
      to: quote.contact_email,
      template: "quote_sent",
      payload: { quoteRef: quote.ref, actionUrl: quoteUrl },
    });
  }

  return NextResponse.json({ ok: true, quoteUrl });
}
