import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { CreateDataRequestSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  const [{ data: requests }, { count: activeShipments }] = await Promise.all([
    supabase
      .from("data_requests")
      .select("id, kind, status, note, created_at, completed_at")
      .eq("customer_id", ctx.customer.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("shipments")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", ctx.customer.id)
      .not("status", "in", "(delivered,cancelled)"),
  ]);

  return NextResponse.json({
    requests: requests ?? [],
    activeShipmentCount: activeShipments ?? 0,
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`data-request:${ip}`, 5, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many privacy requests submitted recently." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateDataRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "validation_failed", message: "Invalid privacy request payload." } },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const { data: existingOpen } = await supabase
    .from("data_requests")
    .select("id, kind, status, created_at")
    .eq("customer_id", ctx.customer.id)
    .eq("kind", parsed.data.kind)
    .in("status", ["open", "in_progress"])
    .maybeSingle();

  if (existingOpen) {
    return NextResponse.json(
      {
        error: {
          code: "duplicate_request",
          message: "You already have an active request of this type awaiting review.",
        },
      },
      { status: 409 }
    );
  }

  const { count: activeShipments } = await supabase
    .from("shipments")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", ctx.customer.id)
    .not("status", "in", "(delivered,cancelled)");

  const noteParts = [parsed.data.note].filter(Boolean);
  if (parsed.data.kind === "deletion" && (activeShipments ?? 0) > 0) {
    noteParts.push(
      `[System note: ${activeShipments} active shipment(s) in transit; anonymisation scheduled after delivery completion.]`
    );
  }

  const { data: created, error } = await supabase
    .from("data_requests")
    .insert({
      customer_id: ctx.customer.id,
      kind: parsed.data.kind,
      status: "open",
      note: noteParts.length > 0 ? noteParts.join(" ") : null,
    })
    .select("id, kind, status, note, created_at, completed_at")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not record your data request." } },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      request: created,
      activeShipmentCount: activeShipments ?? 0,
    },
    { status: 201 }
  );
}
