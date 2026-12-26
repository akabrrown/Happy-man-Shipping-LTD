import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { formatMoney } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { escapeHtml } from "@/lib/security";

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
        "id, number, currency, status, subtotal_minor, discount_minor, total_minor, issued_at, due_at, customer_id, shipment:shipments(tracking_no), invoice_lines(description, quantity, unit_minor, amount_minor)"
      )
      .eq("id", id)
      .eq("customer_id", ctx.customer.id)
      .neq("status", "draft")
      .maybeSingle(),
    supabase
      .from("invoice_balances")
      .select("paid_minor, balance_minor")
      .eq("invoice_id", id)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle(),
  ]);

  if (!invoice) {
    return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
  }

  const lines = (invoice.invoice_lines ?? []) as Array<{
    description: string;
    quantity: number;
    unit_minor: number;
    amount_minor: number;
  }>;
  const ship = Array.isArray(invoice.shipment) ? invoice.shipment[0] : invoice.shipment;
  const paidMinor = balanceRow?.paid_minor ?? 0;
  const balanceMinor = balanceRow?.balance_minor ?? invoice.total_minor;

  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";
  const safeNum = escapeHtml(invoice.number ?? "Issued Invoice");
  const safeCustomerName = escapeHtml(ctx.customer.full_name);
  const safeTracking = ship?.tracking_no ? escapeHtml(ship.tracking_no) : "—";
  const safeStatus = escapeHtml(invoice.status.replace("_", " ").toUpperCase());

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice ${safeNum} — Happy Men Shipping Ltd.</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; max-width: 760px; margin: 36px auto; padding: 0 20px; color: #0E1A33; line-height: 1.5; }
  .toolbar { display: flex; justify-content: flex-end; margin-bottom: 18px; }
  .print-btn { background: #0A2463; color: #fff; border: 0; border-radius: 6px; padding: 8px 16px; font-weight: 600; cursor: pointer; }
  .brand { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0A2463; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { color: #0A2463; margin: 0; font-size: 22px; }
  .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; background: #FAF7F0; border: 1px solid #D8DCE6; border-radius: 8px; padding: 16px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px; }
  th { background: #EEF2F8; color: #0A2463; font-weight: 600; }
  th, td { border-bottom: 1px solid #D8DCE6; padding: 10px 12px; text-align: left; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .totals { margin-top: 20px; margin-left: auto; max-width: 300px; font-size: 14px; }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; font-variant-numeric: tabular-nums; }
  .totals .due { border-top: 2px solid #0A2463; font-weight: 700; font-size: 16px; color: #0A2463; padding-top: 10px; margin-top: 4px; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #D8DCE6; font-size: 12px; color: #56627A; }
  @media print { .no-print { display: none !important; } body { margin: 0; } }
</style>
</head>
<body>
<div class="toolbar no-print">
  <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
</div>
<div class="brand">
  <img src="${escapeHtml(baseUrl)}/logo.webp" alt="Happy Men Shipping Ltd." style="height:52px;width:auto;" />
  <div style="text-align:right">
    <h1>Invoice ${safeNum}</h1>
    <div style="font-size:12px;color:#56627A">Issued: ${escapeHtml(invoice.issued_at?.slice(0, 10) ?? "Pending")}</div>
  </div>
</div>
<div class="meta">
  <div><strong>Billed to:</strong><br>${safeCustomerName}</div>
  <div><strong>Shipment Ref:</strong> ${safeTracking}<br><strong>Status:</strong> ${safeStatus}</div>
</div>
<table>
<thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Amount</th></tr></thead>
<tbody>
${lines
  .map(
    (l) =>
      `<tr><td>${escapeHtml(l.description)}</td><td class="num">${Number(l.quantity)}</td><td class="num">${escapeHtml(
        formatMoney(l.unit_minor, invoice.currency)
      )}</td><td class="num">${escapeHtml(formatMoney(l.amount_minor, invoice.currency))}</td></tr>`
  )
  .join("")}
</tbody>
</table>
<div class="totals">
  <div><span>Subtotal</span><span>${escapeHtml(formatMoney(invoice.subtotal_minor, invoice.currency))}</span></div>
  ${
    invoice.discount_minor > 0
      ? `<div><span>Discount</span><span>-${escapeHtml(formatMoney(invoice.discount_minor, invoice.currency))}</span></div>`
      : ""
  }
  <div><span>Total</span><span>${escapeHtml(formatMoney(invoice.total_minor, invoice.currency))}</span></div>
  <div><span>Paid to date</span><span>${escapeHtml(formatMoney(paidMinor, invoice.currency))}</span></div>
  <div class="due"><span>Balance due</span><span>${escapeHtml(formatMoney(balanceMinor, invoice.currency))}</span></div>
</div>
<div class="footer">
  Happy Men Shipping Ltd. · UK Warehouse: Freeman's Yard, LU7 9HL · Ghana Branch: Plot 8, 35-45 Ankwa Doboro, Nsawam Adoagyiri
</div>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
