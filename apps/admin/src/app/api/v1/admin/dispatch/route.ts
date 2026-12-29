import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const AssignDispatchSchema = z.object({
  shipmentId: z.string().uuid(),
  driverId: z.string().uuid().nullable().optional(),
  markOutForDelivery: z.boolean().optional(),
});

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "gh_warehouse", "support"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = AssignDispatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { message: "Invalid dispatch payload." } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { shipmentId, driverId, markOutForDelivery } = parsed.data;

  if (driverId) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const { data: existing } = await supabase
      .from("delivery_assignments")
      .select("id")
      .eq("shipment_id", shipmentId)
      .in("status", ["assigned", "out", "rescheduled"])
      .maybeSingle();

    const assignErr = existing
      ? (
          await supabase
            .from("delivery_assignments")
            .update({
              rider_id: driverId,
              assigned_by: ctx.userId,
              status: markOutForDelivery ? "out" : "assigned",
              planned_for: todayIso,
              started_at: markOutForDelivery ? new Date().toISOString() : null,
            })
            .eq("id", existing.id)
        ).error
      : (
          await supabase.from("delivery_assignments").insert({
            shipment_id: shipmentId,
            rider_id: driverId,
            assigned_by: ctx.userId,
            status: markOutForDelivery ? "out" : "assigned",
            planned_for: todayIso,
            started_at: markOutForDelivery ? new Date().toISOString() : null,
          })
        ).error;

    if (assignErr) {
      return NextResponse.json({ error: { message: assignErr.message } }, { status: 400 });
    }
  }

  if (markOutForDelivery) {
    const { error: stErr } = await supabase
      .from("shipments")
      .update({ status: "out_for_delivery" })
      .eq("id", shipmentId);
    if (stErr) {
      return NextResponse.json({ error: { message: stErr.message } }, { status: 400 });
    }
    await supabase.from("status_history").insert({
      shipment_id: shipmentId,
      to_status: "out_for_delivery",
      public_place: "Nsawam Adoagyiri, Ghana",
      note: "Dispatched to Ghana rider for final-mile delivery.",
      actor_id: ctx.userId,
    });
  }

  return NextResponse.json({ ok: true });
}
