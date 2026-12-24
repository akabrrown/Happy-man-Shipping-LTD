import { NextResponse } from "next/server";
import { getServiceClient } from "@hms/database";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["uk_warehouse", "gh_warehouse", "ops_manager", "super_admin"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Warehouse role required" } }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    trackingNo?: string;
    description?: string;
    category?: string;
    declaredValueMinor?: number;
    weightKg?: number;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
    shelfLocation?: string;
    condition?: "ok" | "damaged" | "missing";
  } | null;

  if (!body?.trackingNo || !body?.description) {
    return NextResponse.json(
      { error: { code: "validation_failed", message: "Tracking number and description are required" } },
      { status: 400 }
    );
  }

  const supabase = getServiceClient();
  const { data: shipment } = await supabase
    .from("shipments")
    .select("id, tracking_no")
    .eq("tracking_no", body.trackingNo.trim().toUpperCase())
    .maybeSingle();

  if (!shipment) {
    return NextResponse.json(
      { error: { code: "not_found", message: "Shipment not found for that tracking number" } },
      { status: 404 }
    );
  }

  const { count } = await supabase
    .from("packages")
    .select("id", { count: "exact", head: true })
    .eq("shipment_id", shipment.id);

  const seq = (count ?? 0) + 1;
  const labelCode = `${shipment.tracking_no}-${String(seq).padStart(2, "0")}`;

  const { data: pkg, error } = await supabase
    .from("packages")
    .insert({
      shipment_id: shipment.id,
      seq,
      label_code: labelCode,
      description: body.description,
      category: body.category ?? "clothing_personal",
      declared_value_minor: body.declaredValueMinor ?? null,
      declared_currency: body.declaredValueMinor ? "GBP" : null,
      weight_kg: body.weightKg ?? null,
      length_cm: body.lengthCm ?? null,
      width_cm: body.widthCm ?? null,
      height_cm: body.heightCm ?? null,
      shelf_location: body.shelfLocation ?? null,
      condition: body.condition ?? "ok",
      received_at: new Date().toISOString(),
      received_by: ctx.userId,
    })
    .select("id, label_code")
    .single();

  if (error || !pkg) {
    return NextResponse.json({ error: { code: "db_error", message: error?.message ?? "Intake failed" } }, { status: 500 });
  }

  const staffClient = await createAdminServerSupabase();
  await staffClient.rpc("transition_shipment", {
    p_shipment: shipment.id,
    p_to: "received_uk",
    p_place: "Freeman's Yard, LU7 9HL",
    p_public_place: "UK warehouse",
    p_note: `Package ${labelCode} received`,
  });

  return NextResponse.json(pkg, { status: 201 });
}
