import { createClient } from "@neon/neon-js/supabase";

type NeonClient = ReturnType<typeof createClient>;

let publicClient: NeonClient | null = null;

/**
 * Cookie-free anonymous Data API client for public pages and RPCs.
 * Protected application reads and writes use a request-scoped client in each app.
 */
export function getPublicClient(): NeonClient {
  if (publicClient) return publicClient;

  const authUrl = process.env.NEON_AUTH_BASE_URL;
  const dataApiUrl = process.env.NEON_DATA_API_URL;
  if (!authUrl || !dataApiUrl) {
    throw new Error("Missing NEON_AUTH_BASE_URL or NEON_DATA_API_URL");
  }

  publicClient = createClient({
    auth: { url: authUrl, allowAnonymous: true },
    dataApi: { url: dataApiUrl },
  });
  return publicClient;
}
