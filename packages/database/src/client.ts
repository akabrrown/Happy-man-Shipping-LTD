import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Untyped database schema until generated Supabase types are added
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PublicClient = SupabaseClient<any, "public", any>;

let publicClient: PublicClient | null = null;

function readRequiredEnv(name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY"): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required config key: ${name}`);
  }
  if (name === "NEXT_PUBLIC_SUPABASE_URL") {
    try {
      const parsed = new URL(value);
      if (!/^https?:$/.test(parsed.protocol)) {
        throw new Error("invalid protocol");
      }
    } catch {
      throw new Error(`Invalid config key: ${name} must be a valid http(s) URL`);
    }
  }
  return value;
}

/**
 * Cookie-free anonymous Supabase client for public pages and RPCs.
 * Protected application reads and writes use a request-scoped client in each app.
 */
export function getPublicClient(): PublicClient {
  if (publicClient) return publicClient;

  const url = readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = readRequiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  publicClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return publicClient;
}
