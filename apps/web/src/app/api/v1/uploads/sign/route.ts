import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getServiceClient } from "@hms/database";
import { createServerSupabase } from "@/lib/supabase-server";

const ALLOWED_BUCKETS = new Set(["package-photos", "documents", "pod-media"]);

export async function POST(req: Request) {
  const authClient = await createServerSupabase();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    bucket?: string;
    ext?: string;
  } | null;

  const bucket = body?.bucket ?? "package-photos";
  if (!ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: { code: "invalid_bucket", message: "Invalid bucket" } }, { status: 400 });
  }

  const ext = (body?.ext ?? "jpg").replace(/[^a-z0-9]/gi, "").slice(0, 6) || "jpg";
  const path = `${user.id}/${randomUUID()}.${ext}`;

  const supabase = getServiceClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    return NextResponse.json({ error: { code: "storage_error", message: "Could not sign upload URL" } }, { status: 500 });
  }

  return NextResponse.json({ path, signedUrl: data.signedUrl, token: data.token });
}
