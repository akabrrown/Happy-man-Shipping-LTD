import { NextResponse } from "next/server";
import { SubmitPodSchema } from "@hms/types";
import { createRiderServerSupabase } from "@/lib/supabase-server";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createRiderServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });

  const { id: assignmentId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = SubmitPodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "validation_failed", fields: parsed.error.flatten().fieldErrors } }, { status: 400 });
  }

  const input = parsed.data;

  // Insert into proofs_of_delivery (triggers DB check_pod_scan + idempotent client_event_id)
  const { error: podErr } = await supabase.from("proofs_of_delivery").insert({
    assignment_id: assignmentId,
    recipient_name: input.recipientName,
    recipient_phone: input.recipientPhone,
    signature_path: input.signaturePath ?? null,
    typed_name_fallback: input.typedNameFallback ?? null,
    photo_path: input.photoPath,
    delivered_at: input.deliveredAt,
    rider_id: user.id,
    client_event_id: input.clientEventId,
    scanned_package_ids: input.scannedPackageIds,
    pin_verified: Boolean(input.pinCode),
  });

  if (podErr) {
    if (podErr.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: { code: "pod_rejected", message: podErr.message } }, { status: 409 });
  }

  const { data: assignment } = await supabase
    .from("delivery_assignments")
    .update({ status: "delivered", completed_at: input.deliveredAt })
    .eq("id", assignmentId)
    .select("shipment_id")
    .single();

  if (assignment?.shipment_id) {
    await supabase.rpc("transition_shipment", {
      p_shipment: assignment.shipment_id,
      p_to: "delivered",
      p_place: "Ghana delivery",
      p_public_place: "Delivered to recipient",
      p_note: `Signed by ${input.recipientName}`,
    });
  }

  return NextResponse.json({ ok: true });
}
