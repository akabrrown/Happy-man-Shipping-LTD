import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminUsersPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");
  if (!hasAnyRole(ctx, ["super_admin"])) redirect("/");

  const supabase = await createAdminServerSupabase();
  const { data: staff } = await supabase
    .from("profiles")
    .select("id, full_name, email, active, staff_roles(role)")
    .eq("kind", "staff")
    .order("full_name", { ascending: true });

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Staff users &amp; roles</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Accounts are created by Super Admin only. One staff member may hold multiple roles.
      </p>
      <div className="mt-6 space-y-3">
        {(staff ?? []).map((u: any) => {
          const roles = ((u.staff_roles ?? []) as Array<{ role: string }>).map((r: any) => r.role);
          return (
            <div key={u.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#0A2463]">{u.full_name}</p>
                <p className="text-xs text-[#56627A]">{u.email}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {roles.map((r: any) => (
                  <span key={r} className="rounded-[4px] bg-[#EEF2F8] px-2 py-1 font-condensed text-xs text-[#0A2463]">
                    {r}
                  </span>
                ))}
                {!u.active ? (
                  <span className="rounded-[4px] bg-[#B3141F] px-2 py-1 font-condensed text-xs text-white">DISABLED</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
