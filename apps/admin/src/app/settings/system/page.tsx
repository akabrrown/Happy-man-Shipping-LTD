import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminSystemSettingsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("key, value, description")
    .order("key", { ascending: true });

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">System settings</h1>
      <div className="mt-6 space-y-2.5">
        {(settings ?? []).map((s) => (
          <div key={s.key} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-data text-sm text-[#0A2463]">{s.key}</p>
              <p className="mt-0.5 text-xs text-[#56627A]">{s.description}</p>
            </div>
            <span className="font-data text-sm font-semibold text-[#0E1A33]">
              {JSON.stringify(s.value)}
            </span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
