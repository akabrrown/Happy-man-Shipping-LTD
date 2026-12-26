import { cookies } from "next/headers";
import { createClient } from "@neon/neon-js/supabase";

export async function createRiderServerSupabase() {
  const cookieStore = await cookies();
  const client = createClient({
    auth: {
      url: process.env.NEON_AUTH_BASE_URL!,
      allowAnonymous: true,
      fetchOptions: {
        headers: {
          Cookie: cookieStore.getAll().map(({ name, value }) => `${name}=${value}`).join("; "),
        },
      },
    },
    dataApi: { url: process.env.NEON_DATA_API_URL! },
  });
  return client as any;
}
