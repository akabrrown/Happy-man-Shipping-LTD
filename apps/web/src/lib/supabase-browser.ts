import { createClient } from "@neon/neon-js/supabase";

export function createBrowserSupabase() {
  return createClient({
    auth: {
      url: process.env.NEXT_PUBLIC_NEON_AUTH_URL!,
      allowAnonymous: true,
    },
    dataApi: { url: process.env.NEXT_PUBLIC_NEON_DATA_API_URL! },
  }) as any;
}
