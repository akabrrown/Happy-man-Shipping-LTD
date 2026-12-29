import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminContentPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const { data: items } = await supabase
    .from("content_items")
    .select("id, kind, slug, status, updated_at")
    .order("updated_at", { ascending: false });

  const rows = items ?? [];

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
          <div>
            <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
              Content management
            </h1>
            <p className="mt-1 text-sm text-[#56627A]">
              FAQs, testimonials, departure notices, and policy drafts require Manager approval before going live.
            </p>
          </div>
          <Link
            href="/content/approvals"
            className="inline-flex min-h-[38px] items-center rounded-[8px] bg-[#0A2463] px-3.5 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
          >
            Open approvals queue
          </Link>
        </header>

        {rows.length === 0 ? (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 space-y-1.5">
            <h2 className="font-display text-xl text-[#0A2463]">No CMS drafts yet</h2>
            <p className="text-sm text-[#56627A]">
              Seeded FAQs, policies, and departures appear here once submitted for editorial review.
            </p>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
            {rows.map((it: any) => (
              <div key={it.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#956400]">{it.kind}</p>
                  <p className="font-semibold text-[#0A2463]">{it.slug}</p>
                </div>
                <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#0A2463]">
                  {it.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
