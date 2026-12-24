import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminBackupsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: runs } = await supabase
    .from("backup_runs")
    .select("id, kind, started_at, finished_at, status, note")
    .order("started_at", { ascending: false })
    .limit(20);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Backups &amp; restore</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Daily automated backups. Production restores require Super Admin + a second approver (Manager, Secretary, or Director).
      </p>
      <div className="mt-6 space-y-2.5">
        {!runs || runs.length === 0 ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 text-sm text-[#56627A]">
            No backup runs logged yet.
          </div>
        ) : (
          runs.map((r) => (
            <div key={r.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex items-center justify-between">
              <div>
                <p className="font-condensed text-xs uppercase text-[#0A2463]">{r.kind}</p>
                <p className="font-data text-xs text-[#56627A]">{r.started_at}</p>
              </div>
              <span className="font-condensed text-xs uppercase text-[#1E6B3A]">{r.status}</span>
            </div>
          ))
        )}
      </div>
    </AdminShell>
  );
}
