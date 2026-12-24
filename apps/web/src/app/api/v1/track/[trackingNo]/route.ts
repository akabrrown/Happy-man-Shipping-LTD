import { NextResponse } from "next/server";
import { getPublicClient } from "@hms/database";
import { isValidTrackingNo, normalizeTrackingNo } from "@hms/types";
import { checkRateLimit, getClientIp } from "@/lib/security";

const NOT_FOUND_RESPONSE = {
  error: {
    code: "not_found",
    message: "We could not find that tracking number.",
  },
};

export async function GET(
  req: Request,
  context: { params: Promise<{ trackingNo: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`track:${ip}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many tracking requests. Please wait a minute." } },
      { status: 429 }
    );
  }

  const { trackingNo } = await context.params;
  const normalized = normalizeTrackingNo(trackingNo);
  if (!isValidTrackingNo(normalized)) {
    return NextResponse.json(NOT_FOUND_RESPONSE, { status: 404 });
  }

  try {
    const supabase = getPublicClient();
    const { data, error } = await supabase.rpc("public_track", {
      p_tracking_no: normalized,
    });

    if (error || !data) {
      return NextResponse.json(NOT_FOUND_RESPONSE, { status: 404 });
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch {
    return NextResponse.json(NOT_FOUND_RESPONSE, { status: 404 });
  }
}
