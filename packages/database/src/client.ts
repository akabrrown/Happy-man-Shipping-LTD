import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let serviceRoleClient: SupabaseClient | null = null;
let publicAnonClient: SupabaseClient | null = null;

/**
 * Singleton Supabase client using the service-role key.
 * Only for server-side route handlers, webhooks, and background workers.
 */
export function getServiceClient(): SupabaseClient {
  if (serviceRoleClient) return serviceRoleClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  serviceRoleClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return serviceRoleClient;
}

/**
 * Singleton cookie-free public anon client for ISR pages and public RPCs (`public_track`).
 * Preserves static/ISR caching by never touching cookies or request headers.
 */
export function getPublicClient(): SupabaseClient {
  if (publicAnonClient) return publicAnonClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  publicAnonClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return publicAnonClient;
}
