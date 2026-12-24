import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";
import { ScanLookupClient } from "@/components/ScanLookupClient";

export default async function AdminScanPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Warehouse scan &amp; intake</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Scan a package barcode or enter a tracking number to open the shipment record.
      </p>
      <ScanLookupClient />
    </AdminShell>
  );
}
