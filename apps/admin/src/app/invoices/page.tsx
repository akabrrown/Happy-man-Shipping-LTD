import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  InvoiceManager,
  type AdminInvoiceRow,
  type ShipmentChoice,
} from "@/components/InvoiceManager";

export default async function AdminInvoicesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const [{ data: invoices }, { data: shipments }] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, number, currency, status, total_minor, payment_rule, issued_at, shipment_id")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("shipments")
      .select("id, tracking_no, freight_mode")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <InvoiceManager
        initialInvoices={(invoices ?? []) as AdminInvoiceRow[]}
        shipments={(shipments ?? []) as ShipmentChoice[]}
      />
    </AdminShell>
  );
}
