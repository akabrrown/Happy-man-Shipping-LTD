import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminAnalyticsDashboard,
  type DailyVolumePoint,
  type MethodBreakdownItem,
  type PipelineStageCount,
} from "@/components/AdminAnalyticsDashboard";

function formatShortDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!y || !m || !d) return isoDate;
  return `${d} ${months[m - 1] ?? ""}`;
}

export default async function AdminHomePage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();

  const [
    { data: shipments },
    { data: invoices },
    { data: payments },
    { count: newQuotes },
    { count: pendingBookings },
    { count: openTickets },
    { count: pendingApprovals },
    { count: failedNotifications },
    { count: pendingSpn },
    { count: pendingRefunds },
    { data: deliveryRows },
  ] = await Promise.all([
    supabase
      .from("shipments")
      .select("status, freight_mode, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("invoices").select("currency, status, total_minor").neq("status", "draft").limit(1000),
    supabase
      .from("payments")
      .select("currency, amount_minor, method, provider, status")
      .eq("status", "succeeded")
      .limit(1000),
    supabase.from("quotes").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("approvals").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("notification_outbox")
      .select("id", { count: "exact", head: true })
      .eq("needs_call", true),
    supabase
      .from("consignments")
      .select("id", { count: "exact", head: true })
      .eq("mode", "sea")
      .is("spn_code", null),
    supabase.from("refunds").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("delivery_assignments")
      .select("status, rider_id")
      .limit(500),
  ]);

  const shipRows = shipments ?? [];
  const invRows = invoices ?? [];
  const payRows = payments ?? [];

  // Build 30-day daily Sea vs Air series
  const today = new Date();
  const bucketMap = new Map<string, { sea: number; air: number }>();
  const dayKeys: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const dt = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = dt.toISOString().slice(0, 10);
    dayKeys.push(key);
    bucketMap.set(key, { sea: 0, air: 0 });
  }

  let activeShipments = 0;
  let deliveredShipments = 0;
  let seaCount = 0;
  let airCount = 0;
  let bookedCount = 0;
  let ukHubCount = 0;
  let inTransitCount = 0;
  let ghCustomsCount = 0;
  let readyForDispatch = 0;
  let deliveryFailed = 0;

  for (const s of shipRows) {
    if (s.freight_mode === "air") airCount += 1;
    else seaCount += 1;

    const dayKey = typeof s.created_at === "string" ? s.created_at.slice(0, 10) : "";
    const bucket = bucketMap.get(dayKey);
    if (bucket) {
      if (s.freight_mode === "air") bucket.air += 1;
      else bucket.sea += 1;
    }

    if (s.status === "delivered") {
      deliveredShipments += 1;
    } else if (s.status !== "cancelled") {
      activeShipments += 1;
    }

    switch (s.status) {
      case "booking_received":
        bookedCount += 1;
        break;
      case "received_uk":
      case "inspected":
        ukHubCount += 1;
        break;
      case "dispatched":
      case "in_transit":
        inTransitCount += 1;
        break;
      case "arrived_gh":
      case "customs_clearance":
      case "on_hold":
        ghCustomsCount += 1;
        break;
      case "ready_for_collection":
      case "out_for_delivery":
        readyForDispatch += 1;
        break;
      case "delivery_failed":
        deliveryFailed += 1;
        readyForDispatch += 1;
        break;
      default:
        break;
    }
  }

  const dailyVolume30d: DailyVolumePoint[] = dayKeys.map((date) => {
    const b = bucketMap.get(date) ?? { sea: 0, air: 0 };
    return { date, label: formatShortDay(date), sea: b.sea, air: b.air };
  });

  const pipeline: PipelineStageCount[] = [
    { key: "booked", label: "Booked / Awaiting UK intake", count: bookedCount, tone: "navy" },
    { key: "uk_hub", label: "UK Warehouse (LU7 9HL)", count: ukHubCount, tone: "navy" },
    { key: "transit", label: "Dispatched / In transit", count: inTransitCount, tone: "brass" },
    { key: "gh_customs", label: "Ghana arrival & customs", count: ghCustomsCount, tone: "brass" },
    { key: "dispatch", label: "Ready / Out for delivery", count: readyForDispatch, tone: "crimson" },
    { key: "delivered", label: "Delivered in Ghana", count: deliveredShipments, tone: "emerald" },
  ];

  // Financial aggregates by currency
  let collectedGbpMinor = 0;
  let collectedGhsMinor = 0;
  const channelCounts = new Map<string, number>();

  for (const p of payRows) {
    const amt = Number(p.amount_minor ?? 0);
    if (p.currency === "GHS") collectedGhsMinor += amt;
    else collectedGbpMinor += amt;

    const label =
      p.provider === "paystack"
        ? "Paystack (MoMo / Card)"
        : p.provider === "stripe"
        ? "Stripe (UK Card / Apple Pay)"
        : p.method === "mobile_money"
        ? "Branch Mobile Money"
        : p.method === "uk_bank" || p.method === "gh_bank"
        ? "Bank Transfer"
        : "Branch Cash";
    channelCounts.set(label, (channelCounts.get(label) ?? 0) + 1);
  }

  let unpaidInvoices = 0;
  let outstandingGbpMinor = 0;
  let outstandingGhsMinor = 0;
  for (const inv of invRows) {
    if (inv.status === "issued" || inv.status === "part_paid") {
      unpaidInvoices += 1;
      const amt = Number(inv.total_minor ?? 0);
      if (inv.currency === "GHS") outstandingGhsMinor += amt;
      else outstandingGbpMinor += amt;
    }
  }

  const isRiderOnly =
    ctx.roles.includes("rider") &&
    !ctx.roles.some((r) => ["super_admin", "ops_manager", "gh_warehouse"].includes(r));
  const scopedDeliveries = (deliveryRows ?? []).filter((d: any) =>
    isRiderOnly ? d.rider_id === ctx.userId : true
  );
  let riderAssigned = 0;
  let riderOut = 0;
  let riderDelivered = 0;
  let riderFailed = 0;
  for (const d of scopedDeliveries) {
    if (d.status === "assigned" || d.status === "rescheduled") riderAssigned += 1;
    else if (d.status === "out") riderOut += 1;
    else if (d.status === "delivered") riderDelivered += 1;
    else if (d.status === "failed") riderFailed += 1;
  }

  const totalPayCount = payRows.length;
  const paymentMix: MethodBreakdownItem[] = Array.from(channelCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({
      label,
      count,
      pct: totalPayCount > 0 ? Math.round((count / totalPayCount) * 100) : 0,
    }));

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <AdminAnalyticsDashboard
        data={{
          staffName: ctx.fullName,
          roles: ctx.roles,
          dailyVolume30d,
          pipeline,
          totals: {
            activeShipments,
            deliveredShipments,
            totalShipments: shipRows.length,
            seaCount,
            airCount,
            newQuotes: newQuotes ?? 0,
            pendingBookings: pendingBookings ?? 0,
            openTickets: openTickets ?? 0,
            pendingApprovals: pendingApprovals ?? 0,
            failedNotifications: failedNotifications ?? 0,
            unpaidInvoices,
            pendingSpn: pendingSpn ?? 0,
            readyForDispatch,
            deliveryFailed,
            pendingRefunds: pendingRefunds ?? 0,
            collectedGbpMinor,
            collectedGhsMinor,
            outstandingGbpMinor,
            outstandingGhsMinor,
            riderAssigned,
            riderOut,
            riderDelivered,
            riderFailed,
          },
          paymentMix,
        }}
      />
    </AdminShell>
  );
}
