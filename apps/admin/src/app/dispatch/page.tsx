import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { StatusChip } from "@hms/ui";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminDispatchPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: ready } = await supabase
    .from("shipments")
    .select("id, tracking_no, status, delivery_method, recipients(full_name, city, landmark, phone)")
    .in("status", ["ready_for_collection", "delivery_failed", "out_for_delivery"])
    .order("updated_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Ghana dispatch board</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Shipments with unpaid balances are blocked from release unless Manager or Finance approves.
      </p>
      <div className="mt-6 space-y-3">
        {(ready ?? []).map((s) => {
          const rec = Array.isArray(s.recipients) ? s.recipients[0] : s.recipients;
          return (
            <div key={s.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-data text-base text-[#0A2463]">{s.tracking_no}</p>
                {rec ? (
                  <p className="text-sm text-[#0E1A33]">
                    {rec.full_name} · {rec.city} {rec.landmark ? `(${rec.landmark})` : ""} ·{" "}
                    <span className="font-data text-xs">{rec.phone}</span>
                  </p>
                ) : null}
              </div>
              <StatusChip status={s.status} />
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
