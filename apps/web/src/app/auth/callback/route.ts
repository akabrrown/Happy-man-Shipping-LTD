import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { ensureCustomerAccount } from "@/lib/customer-account";
import { sanitizeRedirectPath } from "@/lib/security";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = sanitizeRedirectPath(url.searchParams.get("next"), "/account/shipments");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", url.origin));
  }

  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(new URL("/login?error=expired_link", url.origin));
    }

    await ensureCustomerAccount(data.user);
    return NextResponse.redirect(new URL(next, url.origin));
  } catch {
    return NextResponse.redirect(new URL("/login?error=auth_callback_failed", url.origin));
  }
}
