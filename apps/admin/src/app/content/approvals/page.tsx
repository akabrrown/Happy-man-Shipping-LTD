import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { CmsApprovalButtons } from "@/components/CmsApprovalButtons";

export default async function AdminContentApprovalsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const [{ data: pendingContent }, { data: pendingApprovals }] = await Promise.all([
    supabase.from("content_items").select("id, kind, slug, draft, published").eq("status", "submitted"),
    supabase.from("approvals").select("id, kind, entity, entity_id, reason, created_at").eq("status", "pending"),
  ]);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Manager approvals queue</h1>
      <div className="mt-6 space-y-4">
        <section className="rounded-[8px] border border-[#D8DCE6] bg-white p-5">
          <h2 className="font-display text-xl text-[#0A2463]">Content drafts awaiting approval</h2>
          {!pendingContent || pendingContent.length === 0 ? (
            <p className="mt-2 text-sm text-[#56627A]">No content drafts pending approval.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {pendingContent.map((c: any) => (
                <div key={c.id} className="rounded-[8px] border border-[#D8DCE6] bg-[#FAF7F0] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-condensed text-xs text-[#C9A24B] uppercase">{c.kind}</p>
                      <p className="font-semibold text-[#0A2463]">{c.slug}</p>
                    </div>
                    <CmsApprovalButtons contentId={c.id} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 text-xs font-data">
                    <div className="rounded bg-white p-3 border border-[#D8DCE6]">
                      <p className="font-condensed text-[#56627A] mb-1">CURRENT PUBLISHED</p>
                      <pre className="whitespace-pre-wrap break-words text-[#0E1A33]">
                        {JSON.stringify(c.published ?? {}, null, 2)}
                      </pre>
                    </div>
                    <div className="rounded bg-white p-3 border border-[#0A2463]/30">
                      <p className="font-condensed text-[#0A2463] mb-1">PROPOSED DRAFT</p>
                      <pre className="whitespace-pre-wrap break-words text-[#0E1A33]">
                        {JSON.stringify(c.draft ?? {}, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[8px] border border-[#D8DCE6] bg-white p-5">
          <h2 className="font-display text-xl text-[#0A2463]">Operational &amp; financial approvals</h2>
          {!pendingApprovals || pendingApprovals.length === 0 ? (
            <p className="mt-2 text-sm text-[#56627A]">No pending operational approvals.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {pendingApprovals.map((a: any) => (
                <li key={a.id} className="border-t border-[#D8DCE6] pt-2">
                  <span className="font-condensed uppercase text-xs text-[#C9A24B] mr-2">{a.kind}</span>
                  <span>{a.entity} ({a.entity_id}) — {a.reason ?? "No reason given"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
