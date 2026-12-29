import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { StaffManager, type BranchOption, type StaffRow } from "@/components/StaffManager";

export default async function AdminUsersPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");
  if (!hasAnyRole(ctx, ["super_admin"])) redirect("/");

  const supabase = await createAdminServerSupabase();
  const [{ data: staff }, { data: branches }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, active, staff_roles(role, branch_id)")
      .eq("kind", "staff")
      .order("full_name", { ascending: true }),
    supabase.from("branches").select("id, code, name").order("code", { ascending: true }),
  ]);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <StaffManager
        initialStaff={(staff ?? []) as StaffRow[]}
        branches={(branches ?? []) as BranchOption[]}
        currentUserId={ctx.userId}
      />
    </AdminShell>
  );
}
