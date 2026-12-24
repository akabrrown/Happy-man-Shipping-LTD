import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";
import { ConsignmentActions } from "@/components/ConsignmentActions";

export default async function AdminConsignmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const { id } = await params;
  const supabase = getServiceClient();
  const { data: consignment } = await supabase
    .from("consignments")
    .select("id, ref, mode, status, planned_departure, eta_date, spn_code, spn_validated_at, shipments(id, tracking_no, status)")
    .eq("id", id)
    .maybeSingle();

  if (!consignment) notFound();

  const shipments = (consignment.shipments ?? []) as Array<{
    id: string;
    tracking_no: string;
    status: string;
  }>;

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-condensed text-xs text-[#56627A]">CONSIGNMENT</p>
          <h1 className="font-data text-3xl text-[#0A2463]">{consignment.ref}</h1>
          <p className="text-xs uppercase font-condensed text-[#56627A]">
            {consignment.mode} · {consignment.status} · Departure {consignment.planned_departure ?? "TBD"}
          </p>
        </div>
        <Link href="/consignments" className="text-sm font-semibold text-[#0A2463] underline">
          ← All consignments
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ConsignmentActions
          consignmentId={consignment.id}
          mode={consignment.mode}
          spnCode={consignment.spn_code}
        />

        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <h2 className="font-display text-xl text-[#0A2463]">Loaded shipments ({shipments.length})</h2>
          <div className="mt-4 space-y-2">
            {shipments.map((s) => (
              <Link
                key={s.id}
                href={`/shipments/${s.id}`}
                className="flex items-center justify-between rounded-[6px] border border-[#D8DCE6] p-3 text-sm hover:border-[#0A2463]"
              >
                <span className="font-data text-[#0A2463]">{s.tracking_no}</span>
                <span className="font-condensed text-xs uppercase text-[#56627A]">{s.status}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
