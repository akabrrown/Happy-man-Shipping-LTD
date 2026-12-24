import { NextResponse } from "next/server";
import { formatMoney } from "@hms/types";
import { getServiceClient } from "@hms/database";
import { createServerSupabase } from "@/lib/supabase-server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await createServerSupabase();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = getServiceClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, number, currency, status, subtotal_minor, discount_minor, total_minor, issued_at, customer:customers(full_name, profile_id), invoice_lines(description, quantity, unit_minor, amount_minor)")
    .eq("id", id)
    .maybeSingle();

  if (!invoice) {
    return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
  }

  const cust = Array.isArray(invoice.customer) ? invoice.customer[0] : invoice.customer;
  if (cust?.profile_id !== user.id) {
    return NextResponse.json({ error: { code: "forbidden" } }, { status: 403 });
  }

  const lines = (invoice.invoice_lines ?? []) as Array<{
    description: string;
    quantity: number;
    amount_minor: number;
  }>;

  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Invoice ${invoice.number ?? invoice.id}</title>
<style>body{font-family:sans-serif;max-width:720px;margin:40px auto;color:#0E1A33}.brand{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0A2463;padding-bottom:16px;margin-bottom:24px}h1{color:#0A2463;margin:0;font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border-bottom:1px solid #D8DCE6;padding:10px;text-align:left}.total{font-weight:bold;font-size:18px;margin-top:20px}</style>
</head>
<body>
<div class="brand">
  <img src="${baseUrl}/logo.png" alt="Happy Men Shipping Ltd." style="height:52px;width:auto;" />
  <div style="text-align:right">
    <h1>Invoice ${invoice.number ?? "Draft"}</h1>
    <div style="font-size:12px;color:#56627A">Issued: ${invoice.issued_at?.slice(0, 10) ?? "Pending"}</div>
  </div>
</div>
<p>Customer: ${cust?.full_name ?? ""}</p>
<p>Status: ${invoice.status.toUpperCase()}</p>
<table>
<thead><tr><th>Description</th><th>Qty</th><th>Amount</th></tr></thead>
<tbody>
${lines.map((l) => `<tr><td>${l.description}</td><td>${l.quantity}</td><td>${formatMoney(l.amount_minor, invoice.currency)}</td></tr>`).join("")}
</tbody>
</table>
<p class="total">Total: ${formatMoney(invoice.total_minor, invoice.currency)}</p>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
