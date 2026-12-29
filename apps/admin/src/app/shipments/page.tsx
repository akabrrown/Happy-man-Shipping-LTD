import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PackagePlus, Printer, QrCode } from "lucide-react";
import { StatusChip } from "@hms/ui";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const { q } = await searchParams;
  const supabase = await createAdminServerSupabase();

  let query = supabase
    .from("shipments")
    .select("id, tracking_no, status, freight_mode, delivery_method, estimated_arrival, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (q && q.trim()) {
    query = query.ilike("tracking_no", `%${q.trim()}%`);
  }

  const { data: shipments } = await query;
  const rows = shipments ?? [];

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
          <div>
            <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">Shipments</h1>
            <p className="mt-1 text-sm text-[#56627A]">
              {q ? `Filtered by “${q}”` : "Manage active UK-to-Ghana parcels, intake weights, and 4×6 thermal labels."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/scan"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scan parcel</span>
            </Link>
            <Link
              href="/intake/new"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#0A2463] px-3.5 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
            >
              <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log UK intake</span>
            </Link>
          </div>
        </header>

        {rows.length === 0 ? (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-[480px]">
              <h2 className="font-display text-xl text-[#0A2463]">
                {q ? "No shipments match that search" : "No shipments logged yet"}
              </h2>
              <p className="text-sm text-[#56627A]">
                Log a walk-in or collected parcel at UK intake, or approve an incoming customer booking.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/bookings"
                className="inline-flex min-h-[38px] items-center rounded-[8px] border border-[#D8DCE6] bg-white px-4 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB]"
              >
                Review bookings
              </Link>
              <Link
                href="/intake/new"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17]"
              >
                <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log UK intake</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[12px] border border-[#E4E7EE] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EEF1F6] bg-[#FAFBFD] text-xs font-semibold text-[#56627A]">
                <tr>
                  <th className="p-3.5">Tracking #</th>
                  <th className="p-3.5">Mode</th>
                  <th className="p-3.5">Delivery</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F6]">
                {rows.map((s: any) => (
                  <tr key={s.id} className="hover:bg-[#FAFBFD]">
                    <td className="p-3.5 font-data font-semibold text-[#0A2463]">{s.tracking_no}</td>
                    <td className="p-3.5 uppercase font-condensed text-xs">{s.freight_mode}</td>
                    <td className="p-3.5 text-xs text-[#56627A]">{s.delivery_method}</td>
                    <td className="p-3.5"><StatusChip status={s.status} /></td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                        <Link href={`/shipments/${s.id}`} className="text-[#0A2463] underline">
                          Manage
                        </Link>
                        <Link
                          href={`/shipments/${s.id}/label`}
                          className="inline-flex items-center gap-1 text-[#0A2463] hover:text-[#B3141F]"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>4×6 Label</span>
                        </Link>
                      </div>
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
