import { createBrowserClient } from "@supabase/ssr";

// Next.js only inlines NEXT_PUBLIC_* env vars into client bundles via static dot access.
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in deployment environment."
    );
  }

  return createBrowserClient(url, anonKey);
}
