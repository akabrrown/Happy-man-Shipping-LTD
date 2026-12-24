import { redirect } from "next/navigation";
import { formatMoney } from "@hms/types";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminPaymentsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: payments } = await supabase
    .from("payments")
    .select("id, method, provider, status, amount_minor, currency, reference, fx_rate, paid_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Payments</h1>
      <div className="mt-6 overflow-x-auto rounded-[8px] border border-[#D8DCE6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D8DCE6] bg-[#EEF2F8] font-condensed text-xs text-[#56627A]">
            <tr>
              <th className="p-3">Method</th>
              <th className="p-3">Provider</th>
              <th className="p-3">Amount</th>
              <th className="p-3">FX Rate</th>
              <th className="p-3">Reference</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8DCE6]">
            {(payments ?? []).map((p) => (
              <tr key={p.id}>
                <td className="p-3 text-xs">{p.method}</td>
                <td className="p-3 uppercase font-condensed text-xs">{p.provider}</td>
                <td className="p-3 font-data">{formatMoney(p.amount_minor, p.currency)}</td>
                <td className="p-3 font-data text-xs">{p.fx_rate ?? "—"}</td>
                <td className="p-3 font-data text-xs">{p.reference ?? "—"}</td>
                <td className="p-3 uppercase font-condensed text-xs">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
