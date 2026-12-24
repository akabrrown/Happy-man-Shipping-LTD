import Link from "next/link";
import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { StatusChip } from "@hms/ui";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const { q } = await searchParams;
  const supabase = getServiceClient();

  let query = supabase
    .from("shipments")
    .select("id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (q && q.trim()) {
    query = query.ilike("tracking_no", `%${q.trim()}%`);
  }

  const { data: shipments } = await query;

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#0A2463]">Shipments</h1>
          {q ? <p className="text-sm text-[#56627A]">Filtered by: {q}</p> : null}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[8px] border border-[#D8DCE6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D8DCE6] bg-[#EEF2F8] font-condensed text-xs text-[#56627A]">
            <tr>
              <th className="p-3">Tracking #</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Delivery</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8DCE6]">
            {(shipments ?? []).map((s) => (
              <tr key={s.id} className="hover:bg-[#FAF7F0]">
                <td className="p-3 font-data text-[#0A2463]">{s.tracking_no}</td>
                <td className="p-3 uppercase font-condensed text-xs">{s.freight_mode}</td>
                <td className="p-3 text-xs">{s.delivery_method}</td>
                <td className="p-3"><StatusChip status={s.status} /></td>
                <td className="p-3">
                  <Link href={`/shipments/${s.id}`} className="font-semibold text-[#0A2463] underline">
                    Manage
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
