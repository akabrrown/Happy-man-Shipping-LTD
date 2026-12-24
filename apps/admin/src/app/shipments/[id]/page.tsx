import { notFound, redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { StatusChip } from "@hms/ui";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";
import { ShipmentStatusUpdater } from "@/components/ShipmentStatusUpdater";

export default async function AdminShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const { id } = await params;
  const supabase = getServiceClient();
  const { data: shipment } = await supabase
    .from("shipments")
    .select("id, tracking_no, status, freight_mode, packages(id, label_code, description, condition)")
    .eq("id", id)
    .maybeSingle();

  if (!shipment) notFound();

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-condensed text-xs text-[#56627A]">SHIPMENT</p>
          <h1 className="font-data text-3xl text-[#0A2463]">{shipment.tracking_no}</h1>
        </div>
        <StatusChip status={shipment.status} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ShipmentStatusUpdater shipmentId={shipment.id} currentStatus={shipment.status} />

        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <h2 className="font-display text-xl text-[#0A2463]">Packages</h2>
          <div className="mt-4 space-y-2.5">
            {((shipment.packages ?? []) as Array<{ id: string; label_code: string; description: string; condition: string }>).map((p) => (
              <div key={p.id} className="rounded-[6px] border border-[#D8DCE6] p-3 text-sm">
                <p className="font-data text-[#0A2463]">{p.label_code}</p>
                <p className="text-[#56627A]">{p.description} ({p.condition})</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
