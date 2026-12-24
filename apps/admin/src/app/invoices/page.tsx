import { redirect } from "next/navigation";
import { formatMoney } from "@hms/types";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminInvoicesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, number, currency, status, total_minor, payment_rule, issued_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Invoices</h1>
      <div className="mt-6 overflow-x-auto rounded-[8px] border border-[#D8DCE6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D8DCE6] bg-[#EEF2F8] font-condensed text-xs text-[#56627A]">
            <tr>
              <th className="p-3">Invoice #</th>
              <th className="p-3">Rule</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8DCE6]">
            {(invoices ?? []).map((inv) => (
              <tr key={inv.id}>
                <td className="p-3 font-data text-[#0A2463]">{inv.number ?? "Draft"}</td>
                <td className="p-3 text-xs">{inv.payment_rule}</td>
                <td className="p-3 font-data">{formatMoney(inv.total_minor, inv.currency)}</td>
                <td className="p-3 uppercase font-condensed text-xs">{inv.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
