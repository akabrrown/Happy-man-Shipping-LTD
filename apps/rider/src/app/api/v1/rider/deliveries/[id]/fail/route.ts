import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 });

  const { id: assignmentId } = await context.params;
  const body = (await req.json().catch(() => null)) as {
    reason?: "not_home" | "wrong_address" | "refused" | "other";
    note?: string;
  } | null;

  const { data: assignment, error } = await supabase
    .from("delivery_assignments")
    .update({
      status: "failed",
      failure_reason: body?.reason ?? "other",
      reschedule_note: body?.note ?? null,
    })
    .eq("id", assignmentId)
    .eq("rider_id", user.id)
    .select("shipment_id")
    .single();

  if (error || !assignment) {
    return NextResponse.json({ error: { code: "fail_error", message: error?.message ?? "Not found" } }, { status: 400 });
  }

  await supabase.rpc("transition_shipment", {
    p_shipment: assignment.shipment_id,
    p_to: "delivery_failed",
    p_place: "Ghana delivery attempt",
    p_public_place: "Delivery attempted",
    p_note: body?.note ?? body?.reason ?? "Delivery failed",
  });

  return NextResponse.json({ ok: true });
}
