import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMoney } from "@hms/types";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminQuotesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: quotes } = await supabase
    .from("quotes")
    .select("id, ref, contact_name, contact_phone, origin_city, destination_city, freight_mode, status, price_minor, currency, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Quote inbox</h1>
      <p className="mt-1 text-sm text-[#56627A]">Target first response: under 4 working hours.</p>

      <div className="mt-6 overflow-x-auto rounded-[8px] border border-[#D8DCE6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D8DCE6] bg-[#EEF2F8] font-condensed text-xs text-[#56627A]">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Route</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Price</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8DCE6]">
            {(quotes ?? []).map((q) => (
              <tr key={q.id} className="hover:bg-[#FAF7F0]">
                <td className="p-3 font-data text-[#0A2463]">{q.ref}</td>
                <td className="p-3">
                  <p className="font-semibold">{q.contact_name}</p>
                  <p className="font-data text-xs text-[#56627A]">{q.contact_phone}</p>
                </td>
                <td className="p-3">{q.origin_city} → {q.destination_city}</td>
                <td className="p-3 uppercase font-condensed text-xs">{q.freight_mode}</td>
                <td className="p-3 font-data">
                  {q.price_minor !== null && q.currency ? formatMoney(q.price_minor, q.currency) : "—"}
                </td>
                <td className="p-3 uppercase font-condensed text-xs">{q.status}</td>
                <td className="p-3">
                  <Link href={`/quotes/${q.id}`} className="font-semibold text-[#0A2463] underline">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
