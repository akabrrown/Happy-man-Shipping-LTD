import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  PaymentRecorder,
  type AdminPaymentRow,
  type OpenInvoiceOption,
} from "@/components/PaymentRecorder";

export default async function AdminPaymentsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const [{ data: payments }, { data: openInvoices }] = await Promise.all([
    supabase
      .from("payments")
      .select("id, method, provider, status, amount_minor, currency, reference, fx_rate, paid_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("invoices")
      .select("id, number, currency, total_minor")
      .in("status", ["issued", "part_paid"])
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <PaymentRecorder
        initialPayments={(payments ?? []) as AdminPaymentRow[]}
        openInvoices={(openInvoices ?? []) as OpenInvoiceOption[]}
      />
    </AdminShell>
  );
}
