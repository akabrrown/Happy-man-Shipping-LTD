import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const CompleteDeliverySchema = z.object({
  recipientName: z.string().trim().min(2, "Enter the recipient's full name").max(120),
  recipientPhone: z.string().trim().min(7, "Enter a valid phone number").max(25),
  note: z.string().trim().max(300).optional(),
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
  const parsed = CompleteDeliverySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          message: "Please check the handover fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const { id: assignmentId } = await context.params;
  const supabase = await createAdminServerSupabase();
  const isManager = hasAnyRole(ctx, ["super_admin", "ops_manager", "gh_warehouse"]);

  let lookup = supabase
    .from("delivery_assignments")
    .select("id, shipment_id, rider_id")
    .eq("id", assignmentId);

  if (!isManager) {
    lookup = lookup.eq("rider_id", ctx.userId);
  }

  const { data: assignment, error: lookupErr } = await lookup.maybeSingle();
  if (lookupErr || !assignment) {
    return NextResponse.json(
      { error: { message: "Delivery assignment not found or not assigned to you." } },
      { status: 404 }
    );
  }

  const deliveredAt = new Date().toISOString();
  const { data: pkgRows } = await supabase
    .from("packages")
    .select("id")
    .eq("shipment_id", assignment.shipment_id);

  const scannedPackageIds = (pkgRows ?? []).map((p: { id: string }) => p.id);

  const { error: podErr } = await supabase.from("proofs_of_delivery").insert({
    assignment_id: assignment.id,
    recipient_name: parsed.data.recipientName,
    recipient_phone: parsed.data.recipientPhone,
    typed_name_fallback: parsed.data.recipientName,
    photo_path: "portal-handover-confirmed",
    delivered_at: deliveredAt,
    rider_id: assignment.rider_id,
    client_event_id: crypto.randomUUID(),
    scanned_package_ids: scannedPackageIds,
    pin_verified: false,
  });

  if (podErr && podErr.code !== "23505") {
    return NextResponse.json({ error: { message: podErr.message } }, { status: 400 });
  }

  const { error: updErr } = await supabase
    .from("delivery_assignments")
    .update({ status: "delivered", completed_at: deliveredAt })
    .eq("id", assignment.id);

  if (updErr) {
    return NextResponse.json({ error: { message: updErr.message } }, { status: 400 });
  }

  const noteText = parsed.data.note
    ? `Received by ${parsed.data.recipientName} (${parsed.data.note})`
    : `Received by ${parsed.data.recipientName}`;

  await supabase.rpc("transition_shipment", {
    p_shipment: assignment.shipment_id,
    p_to: "delivered",
    p_place: "Ghana delivery",
    p_public_place: "Delivered to recipient",
    p_note: noteText,
  });

  return NextResponse.json({ ok: true });
}
