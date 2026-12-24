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
    channel?: "whatsapp" | "sms" | "email";
    granted?: boolean;
  } | null;

  if (!body?.channel || typeof body.granted !== "boolean") {
    return NextResponse.json({ error: { code: "validation_failed", message: "Invalid consent payload" } }, { status: 400 });
  }

  const supabase = getServiceClient();
  const { data: customer } = await supabase
    .from("customers")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!customer) {
    return NextResponse.json({ error: { code: "not_found", message: "Customer not found" } }, { status: 404 });
  }

  await supabase.from("consents").insert({
    customer_id: customer.id,
    channel: body.channel,
    purpose: "service_updates",
    granted: body.granted,
    wording_version: "v1",
    source: "portal",
  });

  return NextResponse.json({ ok: true });
}
