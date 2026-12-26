import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(req: Request) {
  const payload = (await req.json().catch(() => null)) as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          statuses?: Array<{ id: string; status: string }>;
          messages?: Array<{ from: string; text?: { body?: string } }>;
        };
      }>;
    }>;
  } | null;

  if (!payload) return NextResponse.json({ received: true });
  const supabase = await createServerSupabase();

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const st of change.value?.statuses ?? []) {
        if (st.status === "delivered" || st.status === "read") {
          await supabase
            .from("notification_outbox")
            .update({ status: "delivered", delivered_at: new Date().toISOString() })
            .eq("provider_ref", st.id);
        } else if (st.status === "failed") {
          await supabase
            .from("notification_outbox")
            .update({ status: "failed", needs_call: true })
            .eq("provider_ref", st.id);
        }
      }

      for (const msg of change.value?.messages ?? []) {
        const text = msg.text?.body?.trim();
        if (!text) continue;
        const { data: customer } = await supabase
          .from("customers")
          .select("id")
          .ilike("phone", `%${msg.from.slice(-9)}`)
          .limit(1)
          .maybeSingle();

        if (customer) {
          const { data: ticket } = await supabase
            .from("tickets")
            .insert({ customer_id: customer.id, category: "other", status: "open" })
            .select("id")
            .single();
          if (ticket) {
            await supabase.from("ticket_messages").insert({
              ticket_id: ticket.id,
              author_kind: "customer",
              body: text,
              channel: "whatsapp",
            });
          }
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
