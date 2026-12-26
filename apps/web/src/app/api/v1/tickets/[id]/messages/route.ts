import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { ReplyTicketSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`ticket-reply:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many messages sent. Please wait a moment." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = ReplyTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: parsed.error.issues[0]?.message ?? "Enter a reply message.",
        },
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const { data: ticket } = await supabase
    .from("tickets")
    .select("id, status, customer_id")
    .eq("id", id)
    .eq("customer_id", ctx.customer.id)
    .maybeSingle();

  if (!ticket) {
    return NextResponse.json({ error: { code: "not_found", message: "Ticket not found." } }, { status: 404 });
  }

  if (ticket.status === "closed") {
    return NextResponse.json(
      { error: { code: "ticket_closed", message: "This ticket is closed. Open a new support ticket if needed." } },
      { status: 409 }
    );
  }

  const { data: message, error } = await supabase
    .from("ticket_messages")
    .insert({
      ticket_id: ticket.id,
      author_kind: "customer",
      author_id: ctx.user.id,
      body: parsed.data.message,
      channel: "portal",
    })
    .select("id, author_kind, body, channel, created_at")
    .single();

  if (error || !message) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not send reply." } },
      { status: 500 }
    );
  }

  if (ticket.status === "pending_customer" || ticket.status === "resolved") {
    await supabase.from("tickets").update({ status: "open" }).eq("id", ticket.id);
  }

  return NextResponse.json({ message }, { status: 201 });
}
