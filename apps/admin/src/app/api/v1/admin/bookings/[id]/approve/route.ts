import { NextResponse } from "next/server";
import { getServiceClient } from "@hms/database";
import { getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "support"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Not permitted" } }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: "approve" | "return";
    reason?: string;
  };

  const supabase = getServiceClient();
  const status = body.action === "return" ? "returned" : "approved";

  const { error } = await supabase
    .from("bookings")
    .update({
      status,
      return_reason: status === "returned" ? body.reason ?? "Details incomplete" : null,
      approved_by: status === "approved" ? ctx.userId : null,
      approved_at: status === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: { code: "db_error", message: error.message } }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status });
}
