import Link from "next/link";
import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export default async function AdminHomePage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const [
    { count: newQuotes },
    { count: pendingBookings },
    { count: activeShipments },
    { count: openTickets },
    { count: pendingApprovals },
    { count: failedNotifications },
    { count: unpaidInvoices },
  ] = await Promise.all([
    supabase.from("quotes").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("shipments").select("id", { count: "exact", head: true }).not("status", "in", "(delivered,cancelled)"),
    supabase.from("tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("approvals").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("notification_outbox").select("id", { count: "exact", head: true }).eq("needs_call", true),
    supabase.from("invoices").select("id", { count: "exact", head: true }).in("status", ["issued", "part_paid"]),
  ]);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Operations home</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Role-scoped overview for {ctx.fullName}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {hasAnyRole(ctx, ["super_admin", "ops_manager", "support"]) ? (
          <Link href="/quotes" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
            <p className="font-condensed text-xs text-[#56627A]">NEW QUOTES</p>
            <p className="mt-1 font-data text-3xl text-[#0A2463]">{newQuotes ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">Target response &lt; 4 working hours</p>
          </Link>
        ) : null}

        {hasAnyRole(ctx, ["super_admin", "ops_manager", "support"]) ? (
          <Link href="/bookings" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
            <p className="font-condensed text-xs text-[#56627A]">BOOKINGS TO APPROVE</p>
            <p className="mt-1 font-data text-3xl text-[#0A2463]">{pendingBookings ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">Review before collection</p>
          </Link>
        ) : null}

        <Link href="/shipments" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
          <p className="font-condensed text-xs text-[#56627A]">ACTIVE SHIPMENTS</p>
          <p className="mt-1 font-data text-3xl text-[#0A2463]">{activeShipments ?? 0}</p>
          <p className="mt-1 text-xs text-[#56627A]">UK &amp; Ghana pipeline</p>
        </Link>

        {hasAnyRole(ctx, ["super_admin", "ops_manager", "finance"]) ? (
          <Link href="/invoices" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
            <p className="font-condensed text-xs text-[#56627A]">OPEN INVOICES</p>
            <p className="mt-1 font-data text-3xl text-[#B3141F]">{unpaidInvoices ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">Issued &amp; part-paid balances</p>
          </Link>
        ) : null}

        {hasAnyRole(ctx, ["super_admin", "ops_manager"]) ? (
          <Link href="/content/approvals" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
            <p className="font-condensed text-xs text-[#56627A]">PENDING APPROVALS</p>
            <p className="mt-1 font-data text-3xl text-[#0A2463]">{pendingApprovals ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">CMS, refunds, discounts</p>
          </Link>
        ) : null}

        {hasAnyRole(ctx, ["super_admin", "ops_manager", "support"]) ? (
          <Link href="/tickets" className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 hover:border-[#0A2463]">
            <p className="font-condensed text-xs text-[#56627A]">OPEN TICKETS</p>
            <p className="mt-1 font-data text-3xl text-[#0A2463]">{openTickets ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">Customer &amp; WhatsApp enquiries</p>
          </Link>
        ) : null}

        {hasAnyRole(ctx, ["super_admin", "ops_manager", "support"]) ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-5">
            <p className="font-condensed text-xs text-[#56627A]">NEEDS PHONE CALL</p>
            <p className="mt-1 font-data text-3xl text-[#F2B33D]">{failedNotifications ?? 0}</p>
            <p className="mt-1 text-xs text-[#56627A]">Failed automated alerts</p>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
