import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminRefundsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: refunds } = await supabase
    .from("refunds")
    .select("id, amount_minor, reason, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Refunds &amp; adjustments</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Maker-checker enforced: Finance requests, Manager or Super Admin approves.
      </p>
      <div className="mt-6 space-y-2.5">
        {(refunds ?? []).map((r) => (
          <div key={r.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex items-center justify-between">
            <div>
              <p className="font-data text-sm text-[#0A2463]">Minor units: {r.amount_minor}</p>
              <p className="text-xs text-[#56627A]">{r.reason}</p>
            </div>
            <span className="font-condensed text-xs uppercase">{r.status}</span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
