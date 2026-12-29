"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CreditCard,
  PackagePlus,
  Plane,
  QrCode,
  Receipt,
  Ship,
  Truck,
  UserPlus,
} from "lucide-react";
import { formatMoney, type AppRole, type CurrencyCode } from "@hms/types";

export interface DailyVolumePoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. 29 Dec
  sea: number;
  air: number;
}

export interface PipelineStageCount {
  key: string;
  label: string;
  count: number;
  tone: "navy" | "brass" | "crimson" | "emerald";
}

export interface MethodBreakdownItem {
  label: string;
  count: number;
  pct: number;
}

export interface AdminDashboardData {
  staffName: string;
  roles: AppRole[];
  dailyVolume30d: DailyVolumePoint[];
  pipeline: PipelineStageCount[];
  totals: {
    activeShipments: number;
    deliveredShipments: number;
    totalShipments: number;
    seaCount: number;
    airCount: number;
    newQuotes: number;
    pendingBookings: number;
    openTickets: number;
    pendingApprovals: number;
    failedNotifications: number;
    unpaidInvoices: number;
    pendingSpn: number;
    readyForDispatch: number;
    deliveryFailed: number;
    pendingRefunds: number;
    collectedGbpMinor: number;
    collectedGhsMinor: number;
    outstandingGbpMinor: number;
    outstandingGhsMinor: number;
    riderAssigned: number;
    riderOut: number;
    riderDelivered: number;
    riderFailed: number;
  };
  paymentMix: MethodBreakdownItem[];
}

type DashboardView = "executive" | "uk_warehouse" | "gh_warehouse" | "rider" | "finance" | "support";

function defaultViewForRoles(roles: AppRole[]): DashboardView {
  if (roles.includes("super_admin") || roles.includes("ops_manager")) return "executive";
  if (roles.includes("rider")) return "rider";
  if (roles.includes("finance")) return "finance";
  if (roles.includes("uk_warehouse")) return "uk_warehouse";
  if (roles.includes("gh_warehouse")) return "gh_warehouse";
  return "support";
}

function allowedViewsForRoles(roles: AppRole[]): Array<{ id: DashboardView; label: string }> {
  if (roles.includes("super_admin") || roles.includes("ops_manager")) {
    return [
      { id: "executive", label: "Executive" },
      { id: "uk_warehouse", label: "UK Warehouse" },
      { id: "gh_warehouse", label: "Ghana Ops" },
      { id: "rider", label: "Rider Delivery" },
      { id: "finance", label: "Finance" },
      { id: "support", label: "Support" },
    ];
  }
  const list: Array<{ id: DashboardView; label: string }> = [];
  if (roles.includes("uk_warehouse")) list.push({ id: "uk_warehouse", label: "UK Warehouse" });
  if (roles.includes("gh_warehouse")) list.push({ id: "gh_warehouse", label: "Ghana Ops" });
  if (roles.includes("rider")) list.push({ id: "rider", label: "My Deliveries" });
  if (roles.includes("finance")) list.push({ id: "finance", label: "Finance" });
  if (roles.includes("support")) list.push({ id: "support", label: "Support" });
  return list.length > 0 ? list : [{ id: "support", label: "Operations" }];
}

const STAGE_BAR_COLOR: Record<PipelineStageCount["tone"], string> = {
  navy: "bg-[#0A2463]",
  brass: "bg-[#C9A24B]",
  crimson: "bg-[#B3141F]",
  emerald: "bg-[#1E6B3A]",
};

export function AdminAnalyticsDashboard({ data }: { data: AdminDashboardData }) {
  const views = React.useMemo(() => allowedViewsForRoles(data.roles), [data.roles]);
  const [activeView, setActiveView] = React.useState<DashboardView>(() =>
    defaultViewForRoles(data.roles)
  );
  const [rangeDays, setRangeDays] = React.useState<7 | 14 | 30>(14);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const visiblePoints = React.useMemo(
    () => data.dailyVolume30d.slice(-rangeDays),
    [data.dailyVolume30d, rangeDays]
  );

  const maxDailyTotal = React.useMemo(() => {
    const m = visiblePoints.reduce((acc, p) => Math.max(acc, p.sea + p.air), 0);
    return Math.max(m, 4);
  }, [visiblePoints]);

  const rangeTotals = React.useMemo(() => {
    return visiblePoints.reduce(
      (acc, p) => ({ sea: acc.sea + p.sea, air: acc.air + p.air }),
      { sea: 0, air: 0 }
    );
  }, [visiblePoints]);

  const hoveredPoint =
    hoveredIdx !== null && visiblePoints[hoveredIdx] ? visiblePoints[hoveredIdx] : null;

  const t = data.totals;
  const deliveryRate =
    t.totalShipments > 0 ? Math.round((t.deliveredShipments / t.totalShipments) * 100) : 0;
  const maxStageCount = Math.max(
    1,
    ...data.pipeline.map((stage) => stage.count)
  );

  // Role-specific KPI strip (4 high-signal metrics)
  const kpiCards = React.useMemo(() => {
    if (activeView === "finance") {
      return [
        {
          label: "Collected (GBP)",
          value: formatMoney(t.collectedGbpMinor, "GBP"),
          sub: "Stripe, UK bank & cash",
          href: "/payments",
          accent: "text-[#1E6B3A]",
        },
        {
          label: "Collected (GHS)",
          value: formatMoney(t.collectedGhsMinor, "GHS"),
          sub: "Paystack MoMo & Ghana branch",
          href: "/payments",
          accent: "text-[#1E6B3A]",
        },
        {
          label: "Outstanding invoices",
          value: String(t.unpaidInvoices),
          sub: `${formatMoney(t.outstandingGbpMinor, "GBP")} · ${formatMoney(t.outstandingGhsMinor, "GHS")}`,
          href: "/invoices",
          accent: t.unpaidInvoices > 0 ? "text-[#B3141F]" : "text-[#0A2463]",
        },
        {
          label: "Pending refunds",
          value: String(t.pendingRefunds),
          sub: "Maker-checker queue",
          href: "/refunds",
          accent: "text-[#956400]",
        },
      ];
    }

    if (activeView === "uk_warehouse") {
      const bookedCount = data.pipeline.find((p) => p.key === "booked")?.count ?? 0;
      const ukHubCount = data.pipeline.find((p) => p.key === "uk_hub")?.count ?? 0;
      return [
        {
          label: "Awaiting UK intake",
          value: String(bookedCount),
          sub: "Booked for drop-off or pickup",
          href: "/bookings",
          accent: "text-[#0A2463]",
        },
        {
          label: "At UK warehouse",
          value: String(ukHubCount),
          sub: "Weighed, labelled & staging",
          href: "/shipments",
          accent: "text-[#0A2463]",
        },
        {
          label: "Sea containers missing SPN",
          value: String(t.pendingSpn),
          sub: "Required before sea dispatch",
          href: "/consignments",
          accent: t.pendingSpn > 0 ? "text-[#956400]" : "text-[#1E6B3A]",
        },
        {
          label: "Bookings to approve",
          value: String(t.pendingBookings),
          sub: "Review before collection",
          href: "/bookings",
          accent: "text-[#0A2463]",
        },
      ];
    }

    if (activeView === "gh_warehouse") {
      const customsCount = data.pipeline.find((p) => p.key === "gh_customs")?.count ?? 0;
      return [
        {
          label: "Arrived / Customs",
          value: String(customsCount),
          sub: "Tema Port & Kotoka Airport",
          href: "/shipments",
          accent: "text-[#0A2463]",
        },
        {
          label: "Ready for dispatch",
          value: String(t.readyForDispatch),
          sub: "Assign Ghana riders",
          href: "/dispatch",
          accent: "text-[#956400]",
        },
        {
          label: "Failed deliveries",
          value: String(t.deliveryFailed),
          sub: "Re-attempt or branch hold",
          href: "/dispatch",
          accent: t.deliveryFailed > 0 ? "text-[#B3141F]" : "text-[#1E6B3A]",
        },
        {
          label: "Delivered to date",
          value: String(t.deliveredShipments),
          sub: `${deliveryRate}% completion rate`,
          href: "/shipments",
          accent: "text-[#1E6B3A]",
        },
      ];
    }

    if (activeView === "rider") {
      return [
        {
          label: "Assigned stops",
          value: String(t.riderAssigned),
          sub: "Ready to start route",
          href: "/my-deliveries",
          accent: "text-[#0A2463]",
        },
        {
          label: "Out for delivery",
          value: String(t.riderOut),
          sub: "Currently in transit",
          href: "/my-deliveries",
          accent: t.riderOut > 0 ? "text-[#956400]" : "text-[#0A2463]",
        },
        {
          label: "Completed deliveries",
          value: String(t.riderDelivered),
          sub: "POD recorded",
          href: "/my-deliveries",
          accent: "text-[#1E6B3A]",
        },
        {
          label: "Failed attempts",
          value: String(t.riderFailed),
          sub: "Needs reschedule or hold",
          href: "/my-deliveries",
          accent: t.riderFailed > 0 ? "text-[#B3141F]" : "text-[#1E6B3A]",
        },
      ];
    }

    if (activeView === "support") {
      return [
        {
          label: "New quotes",
          value: String(t.newQuotes),
          sub: "Target < 4 working hours",
          href: "/quotes",
          accent: t.newQuotes > 0 ? "text-[#956400]" : "text-[#0A2463]",
        },
        {
          label: "Bookings to approve",
          value: String(t.pendingBookings),
          sub: "Customer submissions",
          href: "/bookings",
          accent: "text-[#0A2463]",
        },
        {
          label: "Open tickets",
          value: String(t.openTickets),
          sub: "Portal & WhatsApp issues",
          href: "/tickets",
          accent: t.openTickets > 0 ? "text-[#B3141F]" : "text-[#0A2463]",
        },
        {
          label: "Needs phone call",
          value: String(t.failedNotifications),
          sub: "Failed automated alerts",
          href: "/tickets",
          accent: t.failedNotifications > 0 ? "text-[#956400]" : "text-[#1E6B3A]",
        },
      ];
    }

    // Executive (Super Admin & Ops Manager)
    return [
      {
        label: "Active pipeline",
        value: String(t.activeShipments),
        sub: `${t.seaCount} sea · ${t.airCount} air total`,
        href: "/shipments",
        accent: "text-[#0A2463]",
      },
      {
        label: "Collected revenue",
        value:
          t.collectedGbpMinor > 0 || t.collectedGhsMinor === 0
            ? formatMoney(t.collectedGbpMinor, "GBP")
            : formatMoney(t.collectedGhsMinor, "GHS"),
        sub:
          t.collectedGhsMinor > 0
            ? `+ ${formatMoney(t.collectedGhsMinor, "GHS")} in Ghana`
            : "GBP & GHS settlements",
        href: "/payments",
        accent: "text-[#1E6B3A]",
      },
      {
        label: "Open invoices",
        value: String(t.unpaidInvoices),
        sub: `${formatMoney(t.outstandingGbpMinor, "GBP")} · ${formatMoney(t.outstandingGhsMinor, "GHS")}`,
        href: "/invoices",
        accent: t.unpaidInvoices > 0 ? "text-[#B3141F]" : "text-[#0A2463]",
      },
      {
        label: "Delivered rate",
        value: `${deliveryRate}%`,
        sub: `${t.deliveredShipments} of ${t.totalShipments} shipments`,
        href: "/reports",
        accent: "text-[#0A2463]",
      },
    ];
  }, [activeView, data.pipeline, deliveryRate, t]);

  // Actionable "Needs Attention" feed filtered to real live bottlenecks
  const attentionItems = React.useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      count: number;
      href: string;
      cta: string;
      tone: "crimson" | "brass" | "navy";
    }> = [];

    if (t.newQuotes > 0) {
      items.push({
        id: "quotes",
        label: "Unpriced quote requests awaiting 4-hour response",
        count: t.newQuotes,
        href: "/quotes",
        cta: "Price quotes",
        tone: "brass",
      });
    }
    if (t.pendingBookings > 0) {
      items.push({
        id: "bookings",
        label: "Submitted bookings awaiting approval",
        count: t.pendingBookings,
        href: "/bookings",
        cta: "Approve",
        tone: "navy",
      });
    }
    if (t.pendingSpn > 0) {
      items.push({
        id: "spn",
        label: "Sea consignments missing validated Ghana SPN",
        count: t.pendingSpn,
        href: "/consignments",
        cta: "Enter SPN",
        tone: "brass",
      });
    }
    if (t.openTickets > 0) {
      items.push({
        id: "tickets",
        label: "Open customer support tickets",
        count: t.openTickets,
        href: "/tickets",
        cta: "Reply",
        tone: "crimson",
      });
    }
    if (t.deliveryFailed > 0) {
      items.push({
        id: "failed-delivery",
        label: "Ghana deliveries requiring re-attempt or branch hold",
        count: t.deliveryFailed,
        href: "/dispatch",
        cta: "Dispatch",
        tone: "crimson",
      });
    }
    if (t.pendingApprovals > 0) {
      items.push({
        id: "approvals",
        label: "Manager approvals (CMS drafts / adjustments)",
        count: t.pendingApprovals,
        href: "/content/approvals",
        cta: "Review",
        tone: "navy",
      });
    }
    if (t.failedNotifications > 0) {
      items.push({
        id: "alerts",
        label: "Failed WhatsApp/SMS alerts requiring manual phone call",
        count: t.failedNotifications,
        href: "/tickets",
        cta: "Follow up",
        tone: "crimson",
      });
    }

    return items;
  }, [t]);

  const quickActions = React.useMemo(() => {
    const can = (allowed: AppRole[]) => data.roles.some((r) => allowed.includes(r));
    return [
      {
        href: "/intake/new",
        label: "Log UK intake",
        icon: PackagePlus,
        show: can(["super_admin", "ops_manager", "uk_warehouse", "support"]),
      },
      {
        href: "/consignments",
        label: "New consignment",
        icon: Ship,
        show: can(["super_admin", "ops_manager", "uk_warehouse", "gh_warehouse"]),
      },
      {
        href: "/invoices",
        label: "Issue invoice",
        icon: Receipt,
        show: can(["super_admin", "ops_manager", "finance", "support"]),
      },
      {
        href: "/payments",
        label: "Record payment",
        icon: CreditCard,
        show: can(["super_admin", "ops_manager", "finance"]),
      },
      {
        href: "/dispatch",
        label: "Dispatch rider",
        icon: Truck,
        show: can(["super_admin", "ops_manager", "gh_warehouse", "support"]),
      },
      {
        href: "/settings/users",
        label: "Add staff",
        icon: UserPlus,
        show: can(["super_admin"]),
      },
    ].filter((a) => a.show);
  }, [data.roles]);

  return (
    <div className="space-y-6">
      {/* Header + Role Perspective Switcher */}
      <header className="flex flex-col gap-4 border-b border-[#E4E7EE] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Operations &amp; analytics
          </h1>
          <p className="text-sm text-[#56627A]">
            Live UK-to-Ghana corridor metrics for {data.staffName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {views.length > 1 ? (
            <div
              role="tablist"
              aria-label="Role analytics perspective"
              className="inline-flex flex-wrap rounded-[8px] border border-[#E4E7EE] bg-white p-1"
            >
              {views.map((v) => {
                const selected = activeView === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveView(v.id)}
                    className={`min-h-[32px] rounded-[6px] px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#0A2463] text-white"
                        : "text-[#56627A] hover:text-[#0A2463]"
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          <Link
            href="/scan"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan</span>
          </Link>
        </div>
      </header>

      {/* Unified 4-KPI Strip */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-[12px] border border-[#E4E7EE] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#EEF1F6]"
      >
        {kpiCards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group block p-5 hover:bg-[#FAFBFD] transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#56627A]">{card.label}</p>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-[#8A94A6] group-hover:text-[#0A2463] transition-colors"
                aria-hidden="true"
              />
            </div>
            <p className={`mt-1.5 font-data text-2xl sm:text-3xl font-semibold tabular-nums ${card.accent}`}>
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#56627A] truncate">{card.sub}</p>
          </Link>
        ))}
      </section>

      {/* Compact Action Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.href}
              href={act.href}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#0A2463] hover:border-[#0A2463]/40 hover:bg-[#FAFBFD] transition-colors"
            >
              <Icon className="h-3.5 w-3.5 text-[#56627A]" aria-hidden="true" />
              <span>{act.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Analytics Grid: Volume Chart (7 cols) + Pipeline Funnel (5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Interactive Shipment Volume Bar Chart */}
        <section className="lg:col-span-7 rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg text-[#0A2463]">
                Shipment volume (Sea vs. Air)
              </h2>
              <p className="text-xs text-[#56627A] tabular-nums">
                {hoveredPoint
                  ? `${hoveredPoint.label}: ${hoveredPoint.sea} sea · ${hoveredPoint.air} air (${hoveredPoint.sea + hoveredPoint.air} total)`
                  : `Last ${rangeDays} days: ${rangeTotals.sea} sea · ${rangeTotals.air} air`}
              </p>
            </div>

            <div className="inline-flex rounded-[8px] border border-[#E4E7EE] bg-[#FAFBFD] p-0.5 text-xs">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setRangeDays(days);
                    setHoveredIdx(null);
                  }}
                  className={`min-h-[28px] rounded-[6px] px-2.5 font-semibold transition-colors cursor-pointer ${
                    rangeDays === days
                      ? "bg-[#0A2463] text-white"
                      : "text-[#56627A] hover:text-[#0A2463]"
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Stacked Bar Chart */}
          <div className="pt-2">
            <div className="flex h-48 items-end gap-1.5 sm:gap-2 border-b border-[#EEF1F6] pb-2">
              {visiblePoints.map((pt, idx) => {
                const total = pt.sea + pt.air;
                const heightPct = total > 0 ? Math.max(8, Math.round((total / maxDailyTotal) * 100)) : 3;
                const seaShare = total > 0 ? Math.round((pt.sea / total) * 100) : 0;
                const isHovered = hoveredIdx === idx;
                return (
                  <button
                    key={pt.date}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    aria-label={`${pt.label}: ${pt.sea} sea, ${pt.air} air`}
                    className="group relative flex-1 h-full flex flex-col justify-end items-center focus:outline-none cursor-pointer"
                  >
                    <div
                      className={`w-full max-w-[26px] rounded-t-[4px] overflow-hidden flex flex-col justify-end origin-bottom transition-transform duration-300 ${
                        isHovered ? "scale-y-[1.03]" : "scale-y-100"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    >
                      {total === 0 ? (
                        <div className="h-full w-full bg-[#EEF1F6]" />
                      ) : (
                        <>
                          {pt.air > 0 ? (
                            <div
                              className="w-full bg-[#C9A24B]"
                              style={{ height: `${100 - seaShare}%` }}
                            />
                          ) : null}
                          {pt.sea > 0 ? (
                            <div
                              className="w-full bg-[#0A2463]"
                              style={{ height: `${seaShare}%` }}
                            />
                          ) : null}
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] font-data text-[#8A94A6] tabular-nums">
              <span>{visiblePoints[0]?.label ?? ""}</span>
              <span>{visiblePoints[Math.floor(visiblePoints.length / 2)]?.label ?? ""}</span>
              <span>{visiblePoints[visiblePoints.length - 1]?.label ?? ""}</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#56627A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0A2463]" aria-hidden="true" />
                <Ship className="h-3.5 w-3.5 text-[#0A2463]" aria-hidden="true" />
                <span>Sea freight ({rangeTotals.sea})</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#C9A24B]" aria-hidden="true" />
                <Plane className="h-3.5 w-3.5 text-[#956400]" aria-hidden="true" />
                <span>Air freight ({rangeTotals.air})</span>
              </span>
            </div>
          </div>
        </section>

        {/* Right: Corridor Pipeline Funnel */}
        <section className="lg:col-span-5 rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg text-[#0A2463]">Corridor pipeline stages</h2>
            <p className="text-xs text-[#56627A]">
              Live distribution from UK booking to Ghana handover
            </p>
          </div>

          <div className="space-y-3.5">
            {data.pipeline.map((stage) => {
              const ratio = stage.count > 0 ? Math.max(0.06, stage.count / maxStageCount) : 0;
              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0E1A33]">{stage.label}</span>
                    <span className="font-data font-semibold tabular-nums text-[#0A2463]">
                      {stage.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0F2F7]">
                    <div
                      className={`h-full w-full origin-left rounded-full ${STAGE_BAR_COLOR[stage.tone]}`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Row: Needs Attention Feed (7 cols) + Revenue & Payment Mix (5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Needs Attention Operational Queue */}
        <section className="lg:col-span-7 rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg text-[#0A2463]">Needs attention</h2>
              <p className="text-xs text-[#56627A]">
                SLA items, pending approvals, and bottlenecks requiring action
              </p>
            </div>
            <span className="rounded-full bg-[#F2F4F8] px-2.5 py-0.5 font-data text-xs font-semibold text-[#0A2463] tabular-nums">
              {attentionItems.length}
            </span>
          </div>

          {attentionItems.length === 0 ? (
            <div className="border-t border-[#EEF1F6] pt-4 text-sm text-[#56627A]">
              All queues are clear. No overdue quotes, blocked SPNs, or failed deliveries right now.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1F6] border-t border-[#EEF1F6]">
              {attentionItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-3 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 ${
                        item.tone === "crimson"
                          ? "text-[#B3141F]"
                          : item.tone === "brass"
                          ? "text-[#956400]"
                          : "text-[#0A2463]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm text-[#0E1A33]">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-data text-sm font-semibold tabular-nums text-[#0A2463]">
                      {item.count}
                    </span>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-[32px] items-center rounded-[6px] border border-[#D8DCE6] bg-white px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
                    >
                      {item.cta}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Financial & Payment Channel Health */}
        <section className="lg:col-span-5 rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg text-[#0A2463]">Revenue &amp; channels</h2>
              <p className="text-xs text-[#56627A]">GBP (UK) &amp; GHS (Ghana) ledger split</p>
            </div>
            <Link
              href="/reports"
              className="text-xs font-semibold text-[#0A2463] hover:text-[#B3141F] transition-colors"
            >
              Full reports
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-[#EEF1F6] py-4 tabular-nums">
            <div>
              <p className="text-xs text-[#56627A]">UK Collected (GBP)</p>
              <p className="mt-1 font-data text-lg font-semibold text-[#0A2463]">
                {formatMoney(t.collectedGbpMinor, "GBP")}
              </p>
              <p className="text-[11px] text-[#56627A]">
                Due: {formatMoney(t.outstandingGbpMinor, "GBP")}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#56627A]">Ghana Collected (GHS)</p>
              <p className="mt-1 font-data text-lg font-semibold text-[#1E6B3A]">
                {formatMoney(t.collectedGhsMinor, "GHS")}
              </p>
              <p className="text-[11px] text-[#56627A]">
                Due: {formatMoney(t.outstandingGhsMinor, "GHS")}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#0E1A33]">Payment channel mix</p>
            {data.paymentMix.length === 0 ? (
              <p className="text-xs text-[#56627A]">
                No settled payments yet. Stripe, Paystack MoMo, and manual branch receipts will break down here automatically.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.paymentMix.map((ch) => (
                  <div key={ch.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#4A5568]">{ch.label}</span>
                      <span className="font-data tabular-nums text-[#0A2463]">
                        {ch.count} ({ch.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0F2F7]">
                      <div
                        className="h-full w-full origin-left rounded-full bg-[#0A2463]"
                        style={{ transform: `scaleX(${Math.max(0.05, ch.pct / 100)})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
