import { createAdminServerSupabase, getStaffContext, hasAnyRole } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  RiderDeliveriesManager,
  type RiderAssignmentRow,
} from "@/components/RiderDeliveriesManager";

export default async function AdminMyDeliveriesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const isManager = hasAnyRole(ctx, ["super_admin", "ops_manager", "gh_warehouse"]);

  let query = supabase
    .from("delivery_assignments")
    .select(
      "id, status, planned_for, sequence, failure_reason, reschedule_note, completed_at, shipment:shipments(id, tracking_no, status, freight_mode, delivery_method, recipient:recipients(full_name, phone, address_line, city, landmark))"
    )
    .order("assigned_at", { ascending: false })
    .limit(100);

  if (!isManager) {
    query = query.eq("rider_id", ctx.userId);
  }

  const { data } = await query;

  const normalized: RiderAssignmentRow[] = (data ?? []).map((row: any) => {
    const ship = Array.isArray(row.shipment) ? row.shipment[0] : row.shipment;
    const rec = ship
      ? Array.isArray(ship.recipient)
        ? ship.recipient[0]
        : ship.recipient
      : null;
    return {
      id: row.id,
      status: row.status,
      planned_for: row.planned_for ?? null,
      sequence: row.sequence ?? null,
      failure_reason: row.failure_reason ?? null,
      reschedule_note: row.reschedule_note ?? null,
      completed_at: row.completed_at ?? null,
      shipment: ship
        ? {
            id: ship.id,
            tracking_no: ship.tracking_no,
            status: ship.status,
            freight_mode: ship.freight_mode,
            delivery_method: ship.delivery_method,
            recipient: rec ?? null,
          }
        : null,
    };
  });

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <RiderDeliveriesManager
        initialAssignments={normalized}
        isManagerView={isManager && !ctx.roles.includes("rider")}
      />
    </AdminShell>
  );
}
