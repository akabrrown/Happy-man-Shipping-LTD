import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";

export default async function AdminContentPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: items } = await supabase
    .from("content_items")
    .select("id, kind, slug, status, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Content management</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Changes are saved as drafts and require Manager approval before going live.
      </p>
      <div className="mt-6 space-y-2.5">
        {(items ?? []).map((it) => (
          <div key={it.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 flex items-center justify-between">
            <div>
              <p className="font-condensed text-xs text-[#C9A24B] uppercase">{it.kind}</p>
              <p className="font-semibold text-[#0A2463]">{it.slug}</p>
            </div>
            <span className="font-condensed text-xs uppercase text-[#56627A]">{it.status}</span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
