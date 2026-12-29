import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { sendEmailViaResend, sendSmsAdapter, sendWhatsAppTemplate } from "@hms/notifications";

function getOutboxServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET;
  if (!expected || auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getOutboxServiceClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
      { status: 503 }
    );
  }

  const { data: rows, error } = await supabase.rpc("claim_outbox", { p_limit: 50 });
  if (error || !rows) {
    return NextResponse.json({ processed: 0, error: error?.message });
  }

  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk";
  let sent = 0;
  let failed = 0;

  for (const row of rows as Array<{
    id: string;
    channel: "email" | "whatsapp" | "sms" | "in_app";
    to_address: string | null;
    template: string;
    payload: Record<string, string>;
  }>) {
    if (!row.to_address) {
      await supabase.from("notification_outbox").update({ status: "skipped" }).eq("id", row.id);
      continue;
    }

    const payload = {
      trackingNo: row.payload.tracking_no,
      status: row.payload.status,
      reason: row.payload.reason,
      estimatedArrival: row.payload.estimated_arrival,
      baseUrl,
    };

    const res =
      row.channel === "email"
        ? await sendEmailViaResend({ to: row.to_address, template: row.template, payload })
        : row.channel === "whatsapp"
        ? await sendWhatsAppTemplate({ to: row.to_address, template: row.template, payload })
        : row.channel === "sms"
        ? await sendSmsAdapter({ to: row.to_address, template: row.template, payload })
        : { ok: true };

    if (res.ok) {
      sent += 1;
      await supabase
        .from("notification_outbox")
        .update({
          status: "sent",
          provider_ref: res.providerRef ?? null,
          sent_at: new Date().toISOString(),
        })
        .eq("id", row.id);
    } else {
      failed += 1;
      await supabase.rpc("mark_outbox_failed", {
        p_id: row.id,
        p_error: res.error ?? "Delivery failed",
      });
    }
  }

  return NextResponse.json({ processed: rows.length, sent, failed });
}

export const GET = POST;
