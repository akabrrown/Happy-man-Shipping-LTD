import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const ReplySchema = z.object({
  message: z.string().trim().min(2).max(2000).optional(),
  status: z.enum(["open", "pending_customer", "resolved", "closed"]).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "support", "finance"])) {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = ReplySchema.safeParse(body);
  if (!parsed.success || (!parsed.data.message && !parsed.data.status)) {
    return NextResponse.json({ error: { message: "Provide a reply message or new status." } }, { status: 400 });
  }

  const supabase = await createAdminServerSupabase();
  let createdMessage = null;

  if (parsed.data.message) {
    const { data: msg, error: msgErr } = await supabase
      .from("ticket_messages")
      .insert({
        ticket_id: id,
        author_kind: "staff",
        author_id: ctx.userId,
        body: parsed.data.message,
        channel: "portal",
      })
      .select("id, author_kind, body, created_at")
      .single();

    if (msgErr) {
      return NextResponse.json({ error: { message: msgErr.message } }, { status: 400 });
    }
    createdMessage = msg;
  }

  const nextStatus = parsed.data.status ?? (parsed.data.message ? "pending_customer" : undefined);
  if (nextStatus) {
    const { error: upErr } = await supabase
      .from("tickets")
      .update({ status: nextStatus, assigned_to: ctx.userId })
      .eq("id", id);
    if (upErr) {
      return NextResponse.json({ error: { message: upErr.message } }, { status: 400 });
    }
  }

  return NextResponse.json({ ok: true, status: nextStatus, message: createdMessage });
}
