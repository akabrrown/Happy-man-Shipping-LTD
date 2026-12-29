import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMoney } from "@hms/types";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminQuotesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const { data: quotes } = await supabase
    .from("quotes")
    .select("id, ref, contact_name, contact_phone, origin_city, destination_city, freight_mode, status, price_minor, currency, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = quotes ?? [];

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="space-y-6">
        <header className="border-b border-[#E4E7EE] pb-5">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">Quote inbox</h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Price incoming customer requests and send itemised GBP/GHS quotes within 4 working hours.
          </p>
        </header>

        {rows.length === 0 ? (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 space-y-1.5">
            <h2 className="font-display text-xl text-[#0A2463]">No quote requests yet</h2>
            <p className="text-sm text-[#56627A]">
              When customers submit a quote request on the public site (`/quote`), it arrives here for staff pricing and approval.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[12px] border border-[#E4E7EE] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EEF1F6] bg-[#FAFBFD] text-xs font-semibold text-[#56627A]">
                <tr>
                  <th className="p-3.5">Ref</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Route</th>
                  <th className="p-3.5">Mode</th>
                  <th className="p-3.5">Price</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F6]">
                {rows.map((q: any) => (
                  <tr key={q.id} className="hover:bg-[#FAFBFD]">
                    <td className="p-3.5 font-data font-semibold text-[#0A2463]">{q.ref}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#0E1A33]">{q.contact_name}</p>
                      <p className="font-data text-xs text-[#56627A]">{q.contact_phone}</p>
                    </td>
                    <td className="p-3.5">{q.origin_city} → {q.destination_city}</td>
                    <td className="p-3.5 uppercase font-condensed text-xs">{q.freight_mode}</td>
                    <td className="p-3.5 font-data">
                      {q.price_minor !== null && q.currency ? formatMoney(q.price_minor, q.currency) : "—"}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#0A2463]">
                        {String(q.status).replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <Link href={`/quotes/${q.id}`} className="font-semibold text-[#0A2463] underline">
                        Price / Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
