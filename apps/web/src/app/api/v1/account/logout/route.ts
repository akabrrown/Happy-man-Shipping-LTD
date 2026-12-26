import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST() {
  try {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  } catch {
    // Proceed with clearing client state even if upstream session already expired
  }

  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Clear-Site-Data": '"cookies", "storage"',
        "Cache-Control": "no-store",
      },
    }
  );
}
