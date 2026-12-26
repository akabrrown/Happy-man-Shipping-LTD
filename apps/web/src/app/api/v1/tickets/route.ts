import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { CreateTicketSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  const [{ data: tickets, error: ticketsError }, { data: shipments }] = await Promise.all([
    supabase
      .from("tickets")
      .select(
        "id, ref, category, status, created_at, closed_at, shipment:shipments(id, tracking_no, status), ticket_messages(id, author_kind, body, channel, created_at)"
      )
      .eq("customer_id", ctx.customer.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("shipments")
      .select("id, tracking_no, status, freight_mode")
      .eq("customer_id", ctx.customer.id)
      .order("created_at", { ascending: false }),
  ]);

  if (ticketsError) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not load support tickets." } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    tickets: tickets ?? [],
    shipments: shipments ?? [],
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`ticket-create:${ip}`, 10, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many support tickets opened recently." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: parsed.error.issues[0]?.message ?? "Please describe your issue.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();

  // Verify shipment ownership against IDOR if shipmentId was provided
  let verifiedShipmentId: string | null = null;
  if (parsed.data.shipmentId) {
    const { data: ownedShipment } = await supabase
      .from("shipments")
      .select("id")
      .eq("id", parsed.data.shipmentId)
      .eq("customer_id", ctx.customer.id)
      .maybeSingle();

    if (!ownedShipment) {
      return NextResponse.json(
        { error: { code: "forbidden", message: "Selected shipment does not belong to your account." } },
        { status: 403 }
      );
    }
    verifiedShipmentId = ownedShipment.id;
  }

  const { data: ticket, error } = await supabase
    .from("tickets")
    .insert({
      customer_id: ctx.customer.id,
      shipment_id: verifiedShipmentId,
      category: parsed.data.category,
      status: "open",
    })
    .select("id, ref")
    .single();

  if (error || !ticket) {
    return NextResponse.json({ error: { code: "db_error", message: "Could not open ticket" } }, { status: 500 });
  }

  await supabase.from("ticket_messages").insert({
    ticket_id: ticket.id,
    author_kind: "customer",
    author_id: ctx.user.id,
    body: parsed.data.message,
    channel: "portal",
  });

  return NextResponse.json({ id: ticket.id, ref: ticket.ref }, { status: 201 });
}
