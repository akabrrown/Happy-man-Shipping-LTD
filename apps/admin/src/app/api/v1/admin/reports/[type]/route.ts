import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ type: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "finance", "support"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Not permitted" } }, { status: 403 });
  }

  const { type } = await context.params;
  const supabase = await createAdminServerSupabase();

  if (type === "shipments") {
    const { data } = await supabase
      .from("shipments")
      .select("tracking_no, freight_mode, delivery_method, status, estimated_arrival, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);

    const rows = [
      ["tracking_no", "freight_mode", "delivery_method", "status", "estimated_arrival", "created_at"].join(","),
      ...(data ?? []).map((r: any) =>
        [r.tracking_no, r.freight_mode, r.delivery_method, r.status, r.estimated_arrival ?? "", r.created_at].join(",")
      ),
    ].join("\n");

    return new Response(rows, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hms-shipments-report.csv"',
      },
    });
  }

  const { data: invoices } = await supabase
    .from("invoices")
    .select("number, currency, status, total_minor, issued_at")
    .order("created_at", { ascending: false })
    .limit(1000);

  const rows = [
    ["number", "currency", "status", "total_minor", "issued_at"].join(","),
    ...(invoices ?? []).map((r: any) =>
      [r.number ?? "DRAFT", r.currency, r.status, r.total_minor, r.issued_at ?? ""].join(",")
    ),
  ].join("\n");

  return new Response(rows, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hms-finance-report.csv"',
    },
  });
}
