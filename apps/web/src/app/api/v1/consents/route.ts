import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { UpdateConsentSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  const { data: rows } = await supabase
    .from("consents")
    .select("channel, purpose, granted, created_at")
    .eq("customer_id", ctx.customer.id)
    .order("created_at", { ascending: false });

  const serviceUpdates: Record<"whatsapp" | "sms" | "email", boolean> = {
    whatsapp: false,
    sms: false,
    email: true,
  };
  const marketing: Record<"whatsapp" | "sms" | "email", boolean> = {
    whatsapp: false,
    sms: false,
    email: false,
  };

  const seen = new Set<string>();
  for (const row of (rows ?? []) as Array<{ channel: string; purpose: string; granted: boolean }>) {
    const key = `${row.purpose}:${row.channel}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ch = row.channel;
    if (ch === "whatsapp" || ch === "sms" || ch === "email") {
      if (row.purpose === "marketing") {
        marketing[ch] = Boolean(row.granted);
      } else {
        serviceUpdates[ch] = Boolean(row.granted);
      }
    }
  }

  return NextResponse.json({ serviceUpdates, marketing });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`consent-update:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many preference changes. Please wait a moment." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateConsentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "validation_failed", message: "Invalid consent payload" } },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("consents").insert({
    customer_id: ctx.customer.id,
    channel: parsed.data.channel,
    purpose: parsed.data.purpose,
    granted: parsed.data.granted,
    wording_version: "v1",
    source: "portal",
  });

  if (error) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Could not save consent preference." } },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
