import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const FailDeliverySchema = z.object({
  reason: z.enum(["not_home", "wrong_address", "refused", "other"]),
  note: z.string().trim().min(3, "Add a brief note for Ghana ops").max(300),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["rider", "super_admin", "ops_manager", "gh_warehouse"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = FailDeliverySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          message: "Select a reason and add a short note.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const { id: assignmentId } = await context.params;
  const supabase = await createAdminServerSupabase();
  const isManager = hasAnyRole(ctx, ["super_admin", "ops_manager", "gh_warehouse"]);

  let updateQuery = supabase
    .from("delivery_assignments")
    .update({
      status: "failed",
      failure_reason: parsed.data.reason,
      reschedule_note: parsed.data.note,
    })
    .eq("id", assignmentId);

  if (!isManager) {
    updateQuery = updateQuery.eq("rider_id", ctx.userId);
  }

  const { data: updated, error } = await updateQuery.select("id, shipment_id").single();
  if (error || !updated) {
    return NextResponse.json(
      { error: { message: error?.message ?? "Assignment not found or not assigned to you." } },
      { status: 400 }
    );
  }

  await supabase.rpc("transition_shipment", {
    p_shipment: updated.shipment_id,
    p_to: "delivery_failed",
    p_place: "Ghana delivery attempt",
    p_public_place: "Delivery attempted",
    p_note: `${parsed.data.reason.replaceAll("_", " ")} — ${parsed.data.note}`,
  });

  return NextResponse.json({ ok: true });
}
