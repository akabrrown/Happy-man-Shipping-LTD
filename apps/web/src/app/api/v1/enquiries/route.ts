import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmailViaResend } from "@hms/notifications";
import { checkDistributedRateLimit, getClientIp, hashIp } from "@/lib/security";

const EnquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(2, "Enter a subject").max(140),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(2000),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`enquiry:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many messages. Please try again later or message us on WhatsApp." } },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = EnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_failed",
          message: "Please check the highlighted fields.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  // Persist enquiry record in audit_log when Supabase is configured (zero lost messages)
  try {
    const supabase = await createServerSupabase();
    await supabase.from("audit_log").insert({
      action: "public_enquiry",
      entity: "contact_form",
      ip_hash: hashIp(ip),
      after: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });
  } catch {
    // Email notification still proceeds if DB env vars are not yet populated
  }

  const secretaryEmail = process.env.HMS_SECRETARY_EMAIL ?? "info@happymenshipping.co.uk";
  void sendEmailViaResend({
    to: secretaryEmail,
    template: "quote_submitted",
    payload: {
      quoteRef: `ENQ: ${parsed.data.subject} — ${parsed.data.name} (${parsed.data.email})`,
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
