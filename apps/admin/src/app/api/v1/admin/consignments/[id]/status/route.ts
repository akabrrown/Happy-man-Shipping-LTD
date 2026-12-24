import { NextResponse } from "next/server";
import { ShipmentStatusSchema } from "@hms/types";
import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as {
    to?: string;
    place?: string;
    publicPlace?: string;
  } | null;

  const toParsed = ShipmentStatusSchema.safeParse(body?.to);
  if (!toParsed.success) {
    return NextResponse.json({ error: { code: "validation_failed", message: "Invalid target status" } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  const { data, error } = await supabase.rpc("transition_consignment", {
    p_consignment: id,
    p_to: toParsed.data,
    p_place: body?.place ?? null,
    p_public_place: body?.publicPlace ?? null,
  });

  if (error) {
    return NextResponse.json({ error: { code: "consignment_transition_failed", message: error.message } }, { status: 409 });
  }
  return NextResponse.json({ updatedCount: data });
}
