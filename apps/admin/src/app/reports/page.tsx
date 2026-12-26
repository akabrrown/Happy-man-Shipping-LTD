import { getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminReportsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Reports &amp; exports</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Download operational and financial reports in CSV format for Excel or accounting.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <h2 className="font-display text-xl text-[#0A2463]">Shipments &amp; status report</h2>
          <p className="mt-1 text-sm text-[#56627A]">Air vs sea volume, delivery status, and ETAs.</p>
          <a
            href="/api/v1/admin/reports/shipments"
            className="mt-4 inline-block rounded-[6px] bg-[#0A2463] px-4 py-2 text-sm font-semibold text-white"
          >
            Export CSV
          </a>
        </div>
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <h2 className="font-display text-xl text-[#0A2463]">Finance &amp; invoices report</h2>
          <p className="mt-1 text-sm text-[#56627A]">Issued, part-paid, and paid invoices by currency.</p>
          <a
            href="/api/v1/admin/reports/finance"
            className="mt-4 inline-block rounded-[6px] bg-[#0A2463] px-4 py-2 text-sm font-semibold text-white"
          >
            Export CSV
          </a>
        </div>
      </div>
    </AdminShell>
  );
}
