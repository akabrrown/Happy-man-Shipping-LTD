import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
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
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server component context
          }
        },
      },
    }
  );
}

export async function getStaffContext(): Promise<StaffContext | null> {
  try {
    const supabase = await createAdminServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const [{ data: profile }, { data: roleRows }, { data: aalData }] = await Promise.all([
      supabase.from("profiles").select("full_name, active, kind").eq("id", user.id).maybeSingle(),
      supabase.from("staff_roles").select("role").eq("user_id", user.id),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

    if (!profile || !profile.active || profile.kind !== "staff") return null;
    const roles = (roleRows ?? []).map((r) => r.role as AppRole);
    if (roles.length === 0) return null;

    const requiresMfa = roles.some((r) => MFA_REQUIRED_ROLES.includes(r));
    return {
      userId: user.id,
      email: user.email ?? "",
      fullName: profile.full_name,
      roles,
      requiresMfa,
      aal: aalData?.currentLevel ?? null,
    };
  } catch {
    return null;
  }
}

export function hasAnyRole(ctx: StaffContext, allowed: AppRole[]): boolean {
  return ctx.roles.some((r) => allowed.includes(r));
}
