import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const CreateInvoiceSchema = z.object({
  shipmentId: z.string().uuid("Select a valid shipment"),
  currency: z.enum(["GBP", "GHS"]),
  paymentRule: z.enum([
    "at_dropoff",
    "before_dispatch",
    "on_arrival",
    "before_delivery",
    "deposit_balance",
  ]),
  description: z.string().trim().min(2, "Enter item/freight description").max(300),
  amountMajor: z.number().positive("Amount must be greater than 0").max(1000000),
  dueAt: z.string().trim().optional().or(z.literal("")),
});

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "finance", "support"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = CreateInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { message: "Check invoice fields", fields: parsed.error.flatten().fieldErrors } },
      { status: 400 }
    );
  }

  const supabase = await createAdminServerSupabase();
  const { data: shipment } = await supabase
    .from("shipments")
    .select("id, customer_id, tracking_no")
    .eq("id", parsed.data.shipmentId)
    .maybeSingle();

  if (!shipment) {
    return NextResponse.json({ error: { message: "Shipment not found" } }, { status: 404 });
  }

  const totalMinor = Math.round(parsed.data.amountMajor * 100);
  const year = new Date().getUTCFullYear();
  const seq = Math.floor(1000 + Math.random() * 9000);
  const number = `HMS-INV-${year}-${seq}`;

  const { data: invoice, error: invErr } = await supabase
    .from("invoices")
    .insert({
      number,
      shipment_id: shipment.id,
      customer_id: shipment.customer_id,
      currency: parsed.data.currency,
      status: "issued",
      subtotal_minor: totalMinor,
      discount_minor: 0,
      total_minor: totalMinor,
      payment_rule: parsed.data.paymentRule,
      issued_at: new Date().toISOString(),
      due_at: parsed.data.dueAt ? new Date(parsed.data.dueAt).toISOString() : null,
      created_by: ctx.userId,
    })
    .select("id, number, currency, status, total_minor, payment_rule, issued_at, shipment_id")
    .single();

  if (invErr || !invoice) {
    return NextResponse.json(
      { error: { message: invErr?.message ?? "Could not create invoice" } },
      { status: 400 }
    );
  }

  await supabase.from("invoice_lines").insert({
    invoice_id: invoice.id,
    description: parsed.data.description,
    quantity: 1,
    unit_minor: totalMinor,
    amount_minor: totalMinor,
  });

  return NextResponse.json({ invoice }, { status: 201 });
}
