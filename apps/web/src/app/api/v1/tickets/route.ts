import { NextResponse } from "next/server";
import { getServiceClient } from "@hms/database";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const authClient = await createServerSupabase();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    category?: string;
    message?: string;
    shipmentId?: string;
  } | null;

  if (!body?.message || body.message.trim().length < 5) {
    return NextResponse.json(
      { error: { code: "validation_failed", message: "Please describe your issue." } },
      { status: 400 }
    );
  }

  const supabase = getServiceClient();
  const { data: customer } = await supabase
    .from("customers")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!customer) {
    return NextResponse.json({ error: { code: "customer_not_found", message: "Customer profile missing" } }, { status: 404 });
  }

  const { data: ticket, error } = await supabase
    .from("tickets")
    .insert({
      customer_id: customer.id,
      shipment_id: body.shipmentId ?? null,
      category: body.category ?? "other",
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
    author_id: user.id,
    body: body.message.trim(),
    channel: "portal",
  });

  return NextResponse.json({ id: ticket.id, ref: ticket.ref }, { status: 201 });
}
