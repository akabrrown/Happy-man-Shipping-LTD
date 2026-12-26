import { cookies } from "next/headers";
import { createClient } from "@neon/neon-js/supabase";
import type { AppRole } from "@hms/types";

export interface StaffContext {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  requiresMfa: boolean;
  aal: string | null;
}

const MFA_REQUIRED_ROLES: AppRole[] = ["super_admin", "ops_manager", "finance"];

export async function createAdminServerSupabase() {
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

export async function getStaffContext(): Promise<StaffContext | null> {
  try {
    const supabase = await createAdminServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const [{ data: profile }, { data: roleRows }] = await Promise.all([
      supabase.from("profiles").select("full_name, active, kind").eq("id", user.id).maybeSingle(),
      supabase.from("staff_roles").select("role").eq("user_id", user.id),
    ]);

    if (!profile || !profile.active || profile.kind !== "staff") return null;
    const roles = (roleRows ?? []).map((r: any) => r.role as AppRole);
    if (roles.length === 0) return null;

    const requiresMfa = roles.some((r: AppRole) => MFA_REQUIRED_ROLES.includes(r));
    return {
      userId: user.id,
      email: user.email ?? "",
      fullName: profile.full_name,
      roles,
      requiresMfa,
      aal: null,
    };
  } catch {
    return null;
  }
}

export function hasAnyRole(ctx: StaffContext, allowed: AppRole[]): boolean {
  return ctx.roles.some((r) => allowed.includes(r));
}
