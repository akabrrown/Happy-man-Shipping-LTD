import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminTicketsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, ref, category, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Support inbox</h1>
      <div className="mt-6 space-y-2.5">
        {(tickets ?? []).map((t) => (
          <div key={t.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex items-center justify-between">
            <div>
              <p className="font-data text-sm text-[#0A2463]">{t.ref}</p>
              <p className="text-xs uppercase font-condensed text-[#56627A]">{t.category}</p>
            </div>
            <span className="font-condensed text-xs uppercase">{t.status}</span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
