import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminConsignmentsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: consignments } = await supabase
    .from("consignments")
    .select("id, ref, mode, status, planned_departure, eta_date, spn_code, spn_validated_at")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Consignments (Sea &amp; Air)</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Sea consignments require a validated Ghana Smart Port Note (SPN) before dispatch.
      </p>

      <div className="mt-6 space-y-3">
        {(consignments ?? []).map((c) => (
          <div key={c.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-data text-base text-[#0A2463]">{c.ref}</p>
              <p className="text-xs uppercase font-condensed text-[#56627A]">
                {c.mode} · {c.status} · Departure: {c.planned_departure ?? "TBD"}
              </p>
            </div>
            <div className="text-right text-xs">
              {c.mode === "sea" ? (
                <p className="font-data">
                  SPN: {c.spn_code ? `${c.spn_code} (Validated)` : "Pending SPN"}
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
