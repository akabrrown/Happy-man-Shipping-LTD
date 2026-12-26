import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { NextResponse } from "next/server";
import { StatusTransitionInputSchema } from "@hms/types";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = StatusTransitionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "validation_failed", fields: parsed.error.flatten().fieldErrors } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { data, error } = await supabase.rpc("transition_shipment", {
    p_shipment: id,
    p_to: parsed.data.to,
    p_place: parsed.data.place ?? null,
    p_public_place: parsed.data.publicPlace ?? null,
    p_note: parsed.data.note ?? null,
    p_override_reason: parsed.data.overrideReason ?? null,
  });

  if (error) {
    return NextResponse.json({ error: { code: "transition_rejected", message: error.message } }, { status: 409 });
  }
  return NextResponse.json(data);
}
