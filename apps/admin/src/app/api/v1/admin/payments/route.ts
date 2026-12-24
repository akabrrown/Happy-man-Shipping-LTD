import { NextResponse } from "next/server";
import { RecordManualPaymentSchema } from "@hms/types";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["finance", "super_admin"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Finance or Super Admin required" } }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = RecordManualPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "validation_failed", fields: parsed.error.flatten().fieldErrors } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { data, error } = await supabase
    .from("payments")
    .insert({
      invoice_id: parsed.data.invoiceId,
      method: parsed.data.method,
      provider: "manual",
      status: "succeeded",
      amount_minor: parsed.data.amountMinor,
      currency: parsed.data.currency,
      fx_pair: parsed.data.fxPair ?? null,
      fx_rate: parsed.data.fxRate ?? null,
      reference: parsed.data.reference,
      proof_path: parsed.data.proofPath ?? null,
      recorded_by: ctx.userId,
      paid_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: { code: "payment_error", message: error.message } }, { status: 400 });
  }
  return NextResponse.json(data, { status: 201 });
}
