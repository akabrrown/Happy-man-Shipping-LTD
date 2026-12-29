import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { ConsignmentManager, type ConsignmentRow } from "@/components/ConsignmentManager";

export default async function AdminConsignmentsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const { data: consignments } = await supabase
    .from("consignments")
    .select("id, ref, mode, status, planned_departure, eta_date, spn_code, spn_validated_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <ConsignmentManager initialRows={(consignments ?? []) as ConsignmentRow[]} />
    </AdminShell>
  );
}
