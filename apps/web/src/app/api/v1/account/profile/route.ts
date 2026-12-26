import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { UpdateCustomerProfileSchema } from "@hms/types";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const supabase = await createServerSupabase();
  const { data: addresses } = await supabase
    .from("addresses")
    .select("id, label, line1, line2, city, region, postcode, country, landmark, digital_address, created_at")
    .eq("customer_id", ctx.customer.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    customer: {
      id: ctx.customer.id,
      fullName: ctx.customer.full_name,
      email: ctx.user.email ?? ctx.customer.email ?? "",
      phone: ctx.customer.phone ?? "",
      companyName: ctx.customer.company_name ?? "",
    },
    addresses: addresses ?? [],
  });
}

export async function PUT(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`profile-update:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many profile updates. Try again in a minute." } },
      { status: 429 }
    );
  }

  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateCustomerProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Check the highlighted profile fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createServerSupabase();

  const [profileRes, customerRes] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        full_name: input.fullName,
        phone: input.phone ?? null,
      })
      .eq("id", ctx.user.id),
    supabase
      .from("customers")
      .update({
        full_name: input.fullName,
        phone: input.phone ?? null,
        company_name: input.companyName ?? null,
      })
      .eq("id", ctx.customer.id)
      .select("id, full_name, phone, email, company_name")
      .single(),
  ]);

  if (profileRes.error || customerRes.error || !customerRes.data) {
    return NextResponse.json(
      { error: { code: "db_error", message: "Unable to update profile details right now." } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    customer: {
      id: customerRes.data.id,
      fullName: customerRes.data.full_name,
      email: ctx.user.email ?? customerRes.data.email ?? "",
      phone: customerRes.data.phone ?? "",
      companyName: customerRes.data.company_name ?? "",
    },
  });
}
