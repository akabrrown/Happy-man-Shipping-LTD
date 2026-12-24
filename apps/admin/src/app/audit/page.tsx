import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminAuditPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: logs } = await supabase
    .from("audit_log")
    .select("id, at, actor_id, action, entity, entity_id")
    .order("at", { ascending: false })
    .limit(100);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Immutable audit log</h1>
      <p className="mt-1 text-sm text-[#56627A]">Append-only record of sensitive actions and overrides.</p>
      <div className="mt-6 overflow-x-auto rounded-[8px] border border-[#D8DCE6] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#D8DCE6] bg-[#EEF2F8] font-condensed text-[#56627A]">
            <tr>
              <th className="p-3">Time (UTC)</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">Entity ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8DCE6]">
            {(logs ?? []).map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-data">{l.at.slice(0, 19).replace("T", " ")}</td>
                <td className="p-3 font-semibold text-[#0A2463]">{l.action}</td>
                <td className="p-3">{l.entity}</td>
                <td className="p-3 font-data text-[#56627A]">{l.entity_id ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
