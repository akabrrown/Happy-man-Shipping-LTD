import { NextResponse } from "next/server";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["uk_warehouse", "ops_manager", "super_admin"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Not permitted" } }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as { spnCode?: string } | null;
  if (!body?.spnCode || body.spnCode.trim().length < 4) {
    return NextResponse.json({ error: { code: "invalid_spn", message: "Enter a valid Smart Port Note code" } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { data, error } = await supabase.rpc("record_spn", {
    p_consignment: id,
    p_code: body.spnCode.trim(),
  });

  if (error) {
    return NextResponse.json({ error: { code: "spn_error", message: error.message } }, { status: 400 });
  }
  return NextResponse.json(data);
}
