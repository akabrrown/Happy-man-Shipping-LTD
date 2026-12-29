import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  DispatchBoard,
  type DispatchShipmentRow,
  type RiderOption,
} from "@/components/DispatchBoard";

export default async function AdminDispatchPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const [{ data: ready }, { data: riderRoleRows }] = await Promise.all([
    supabase
      .from("shipments")
      .select("id, tracking_no, status, delivery_method, recipients(full_name, city, landmark, phone)")
      .in("status", ["ready_for_collection", "delivery_failed", "out_for_delivery"])
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("staff_roles")
      .select("profile:profiles(id, full_name, phone, active)")
      .eq("role", "rider"),
  ]);

  const riders: RiderOption[] = [];
  for (const row of riderRoleRows ?? []) {
    const p = Array.isArray((row as any).profile) ? (row as any).profile[0] : (row as any).profile;
    if (p && p.active) {
      riders.push({ id: p.id, full_name: p.full_name, phone: p.phone ?? null });
    }
  }

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <DispatchBoard
        initialShipments={(ready ?? []) as DispatchShipmentRow[]}
        riders={riders}
      />
    </AdminShell>
  );
}
