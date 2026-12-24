import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminPoliciesPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: policies } = await supabase
    .from("policy_versions")
    .select("id, slug, version, title, status, requires_reaccept, published_at")
    .order("slug", { ascending: true });

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Versioned legal policies</h1>
      <div className="mt-6 space-y-2.5">
        {(policies ?? []).map((p) => (
          <div key={p.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#0A2463]">{p.title}</p>
              <p className="font-data text-xs text-[#56627A]">/{p.slug} · v{p.version}</p>
            </div>
            <span className="font-condensed text-xs uppercase text-[#1E6B3A]">{p.status}</span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
