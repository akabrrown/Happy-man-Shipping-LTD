import { NextResponse } from "next/server";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["rider", "super_admin", "ops_manager", "gh_warehouse"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  const { id: assignmentId } = await context.params;
  const supabase = await createAdminServerSupabase();

  const isManager = hasAnyRole(ctx, ["super_admin", "ops_manager", "gh_warehouse"]);
  let query = supabase
    .from("delivery_assignments")
    .update({ status: "out", started_at: new Date().toISOString() })
    .eq("id", assignmentId);

  if (!isManager) {
    query = query.eq("rider_id", ctx.userId);
  }

  const { data: updated, error } = await query.select("id, shipment_id").single();
  if (error || !updated) {
    return NextResponse.json(
      { error: { message: error?.message ?? "Assignment not found or not assigned to you." } },
      { status: 400 }
    );
  }

  await supabase.rpc("transition_shipment", {
    p_shipment: updated.shipment_id,
    p_to: "out_for_delivery",
    p_place: "Ghana delivery route",
    p_public_place: "Out for delivery in Ghana",
    p_note: `Rider ${ctx.fullName} started final-mile delivery.`,
  });

  return NextResponse.json({ ok: true });
}
