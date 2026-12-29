import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const CreateConsignmentSchema = z.object({
  mode: z.enum(["sea", "air"]),
  carrier: z.string().trim().max(120).optional().or(z.literal("")),
  vesselOrFlight: z.string().trim().max(120).optional().or(z.literal("")),
  plannedDeparture: z.string().trim().optional().or(z.literal("")),
  etaDate: z.string().trim().optional().or(z.literal("")),
});

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = CreateConsignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { message: "Check consignment fields", fields: parsed.error.flatten().fieldErrors } },
      { status: 400 }
    );
  }

  const year = new Date().getUTCFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const ref = `HMS-${parsed.data.mode === "sea" ? "SEA" : "AIR"}-${year}-${suffix}`;

  const supabase = await createAdminServerSupabase();
  const { data, error } = await supabase
    .from("consignments")
    .insert({
      ref,
      mode: parsed.data.mode,
      status: "planning",
      carrier: parsed.data.carrier || null,
      vessel_or_flight: parsed.data.vesselOrFlight || null,
      planned_departure: parsed.data.plannedDeparture || null,
      eta_date: parsed.data.etaDate || null,
      created_by: ctx.userId,
    })
    .select("id, ref, mode, status, planned_departure, eta_date, spn_code, spn_validated_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: { message: error?.message ?? "Could not create consignment" } },
      { status: 400 }
    );
  }

  return NextResponse.json({ consignment: data }, { status: 201 });
}
