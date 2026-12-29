"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  Truck,
  X,
} from "lucide-react";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export interface RiderAssignmentRow {
  id: string;
  status: string;
  planned_for: string | null;
  sequence: number | null;
  failure_reason: string | null;
  reschedule_note: string | null;
  completed_at: string | null;
  shipment: {
    id: string;
    tracking_no: string;
    status: string;
    freight_mode: string;
    delivery_method: string;
    recipient: {
      full_name: string;
      phone: string;
      address_line: string;
      city: string;
      landmark: string | null;
    } | null;
  } | null;
}

const CompleteSchema = z.object({
  recipientName: z.string().trim().min(2, "Enter the name of the person receiving the parcel"),
  recipientPhone: z.string().trim().min(7, "Enter a valid recipient phone number"),
  note: z.string().trim().max(300).optional(),
});

const FailSchema = z.object({
  reason: z.enum(["not_home", "wrong_address", "refused", "other"]),
  note: z.string().trim().min(3, "Add a short note for Ghana operations"),
});

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  assigned: { label: "Assigned", cls: "bg-[#EEF2F8] text-[#0A2463]" },
  out: { label: "Out for delivery", cls: "bg-[#FBF3DB] text-[#956400]" },
  rescheduled: { label: "Rescheduled", cls: "bg-[#FBF3DB] text-[#956400]" },
  delivered: { label: "Delivered", cls: "bg-[#EDF3EC] text-[#1E6B3A]" },
  failed: { label: "Failed attempt", cls: "bg-[#FDEBEC] text-[#B3141F]" },
  cancelled: { label: "Cancelled", cls: "bg-[#EEF1F6] text-[#56627A]" },
};

function sanitizeWhatsApp(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) return `233${digits.slice(1)}`;
  return digits;
}

export function RiderDeliveriesManager({
  initialAssignments,
  isManagerView,
}: {
  initialAssignments: RiderAssignmentRow[];
  isManagerView: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"todo" | "delivered" | "failed" | "all">("todo");
  const [query, setQuery] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "good" | "problem";
    message: string;
  } | null>(null);

  // Active modal state
  const [completing, setCompleting] = React.useState<RiderAssignmentRow | null>(null);
  const [podName, setPodName] = React.useState("");
  const [podPhone, setPodPhone] = React.useState("");
  const [podNote, setPodNote] = React.useState("");
  const [podErrors, setPodErrors] = React.useState<Record<string, string>>({});

  const [failing, setFailing] = React.useState<RiderAssignmentRow | null>(null);
  const [failReason, setFailReason] = React.useState<"not_home" | "wrong_address" | "refused" | "other">("not_home");
  const [failNote, setFailNote] = React.useState("");
  const [failErrors, setFailErrors] = React.useState<Record<string, string>>({});

  const counts = React.useMemo(() => {
    let assigned = 0;
    let out = 0;
    let delivered = 0;
    let failed = 0;
    for (const a of initialAssignments) {
      if (a.status === "assigned" || a.status === "rescheduled") assigned += 1;
      else if (a.status === "out") out += 1;
      else if (a.status === "delivered") delivered += 1;
      else if (a.status === "failed") failed += 1;
    }
    return { assigned, out, delivered, failed };
  }, [initialAssignments]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialAssignments.filter((item) => {
      if (tab === "todo" && !["assigned", "out", "rescheduled"].includes(item.status)) {
        return false;
      }
      if (tab === "delivered" && item.status !== "delivered") return false;
      if (tab === "failed" && item.status !== "failed") return false;

      if (!q) return true;
      const track = item.shipment?.tracking_no?.toLowerCase() ?? "";
      const name = item.shipment?.recipient?.full_name?.toLowerCase() ?? "";
      const city = item.shipment?.recipient?.city?.toLowerCase() ?? "";
      const phone = item.shipment?.recipient?.phone?.toLowerCase() ?? "";
      return track.includes(q) || name.includes(q) || city.includes(q) || phone.includes(q);
    });
  }, [initialAssignments, tab, query]);

  async function startDelivery(assignmentId: string) {
    setBusyId(assignmentId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/admin/my-deliveries/${assignmentId}/start`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ tone: "problem", message: json?.error?.message ?? "Could not start delivery." });
        return;
      }
      setFeedback({ tone: "good", message: "Stop marked out for delivery." });
      router.refresh();
    } catch {
      setFeedback({ tone: "problem", message: "Network error. Check your connection and retry." });
    } finally {
      setBusyId(null);
    }
  }

  function openCompleteModal(item: RiderAssignmentRow) {
    setCompleting(item);
    setPodName(item.shipment?.recipient?.full_name ?? "");
    setPodPhone(item.shipment?.recipient?.phone ?? "");
    setPodNote("");
    setPodErrors({});
    setFeedback(null);
  }

  async function submitComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!completing) return;
    const parsed = CompleteSchema.safeParse({
      recipientName: podName,
      recipientPhone: podPhone,
      note: podNote || undefined,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setPodErrors({
        recipientName: flat.recipientName?.[0] ?? "",
        recipientPhone: flat.recipientPhone?.[0] ?? "",
      });
      return;
    }

    setBusyId(completing.id);
    setPodErrors({});
    try {
      const res = await fetch(`/api/v1/admin/my-deliveries/${completing.id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ tone: "problem", message: json?.error?.message ?? "Could not record handover." });
        return;
      }
      setCompleting(null);
      setFeedback({ tone: "good", message: "Proof of delivery saved and shipment marked delivered." });
      router.refresh();
    } catch {
      setFeedback({ tone: "problem", message: "Network error while saving handover." });
    } finally {
      setBusyId(null);
    }
  }

  function openFailModal(item: RiderAssignmentRow) {
    setFailing(item);
    setFailReason("not_home");
    setFailNote("");
    setFailErrors({});
    setFeedback(null);
  }

  async function submitFail(e: React.FormEvent) {
    e.preventDefault();
    if (!failing) return;
    const parsed = FailSchema.safeParse({ reason: failReason, note: failNote });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFailErrors({
        reason: flat.reason?.[0] ?? "",
        note: flat.note?.[0] ?? "",
      });
      return;
    }

    setBusyId(failing.id);
    setFailErrors({});
    try {
      const res = await fetch(`/api/v1/admin/my-deliveries/${failing.id}/fail`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ tone: "problem", message: json?.error?.message ?? "Could not log failed attempt." });
        return;
      }
      setFailing(null);
      setFeedback({ tone: "good", message: "Failed attempt logged for Ghana dispatch follow-up." });
      router.refresh();
    } catch {
      setFeedback({ tone: "problem", message: "Network error while logging attempt." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#0A2463] tracking-tight">
            {isManagerView ? "Active Rider Deliveries" : "My Deliveries"}
          </h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Call recipients, start final-mile stops, and record proof of delivery in real time.
          </p>
        </div>
      </header>

      {/* KPI Strip */}
      <section className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4E7EE] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Assigned</p>
          <p className="mt-1 font-display text-2xl text-[#0A2463] tabular-nums">{counts.assigned}</p>
        </div>
        <div className="rounded-xl border border-[#E4E7EE] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Out for delivery</p>
          <p className="mt-1 font-display text-2xl text-[#956400] tabular-nums">{counts.out}</p>
        </div>
        <div className="rounded-xl border border-[#E4E7EE] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Delivered</p>
          <p className="mt-1 font-display text-2xl text-[#1E6B3A] tabular-nums">{counts.delivered}</p>
        </div>
        <div className="rounded-xl border border-[#E4E7EE] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Failed attempts</p>
          <p className="mt-1 font-display text-2xl text-[#B3141F] tabular-nums">{counts.failed}</p>
        </div>
      </section>

      {feedback ? (
        <AlertPanel
          tone={feedback.tone}
          title={feedback.tone === "good" ? "Updated" : "Action required"}
        >
          {feedback.message}
        </AlertPanel>
      ) : null}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E4E7EE] bg-white p-1">
          {(
            [
              { id: "todo", label: `To do (${counts.assigned + counts.out})` },
              { id: "delivered", label: `Delivered (${counts.delivered})` },
              { id: "failed", label: `Failed (${counts.failed})` },
              { id: "all", label: `All (${initialAssignments.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.id
                  ? "bg-[#0A2463] text-white"
                  : "text-[#56627A] hover:bg-[#F5F7FB] hover:text-[#0A2463]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A94A6]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tracking, recipient, city…"
            className="w-full rounded-xl border border-[#E4E7EE] bg-white pl-9 pr-3 py-2 text-sm text-[#0E1A33] placeholder:text-[#8A94A6] focus:border-[#0A2463] focus:outline-none"
          />
        </div>
      </div>

      {/* Stop Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E4E7EE] bg-white p-10 text-center">
          <Navigation className="mx-auto h-8 w-8 text-[#8A94A6]" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-[#0A2463]">No delivery stops here</p>
          <p className="mt-1 text-sm text-[#56627A]">
            When Ghana warehouse dispatch assigns parcels to your route, they appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const rec = item.shipment?.recipient;
            const badge = STATUS_BADGE[item.status] ?? {
              label: item.status,
              cls: "bg-[#EEF1F6] text-[#56627A]",
            };
            const isActionable = ["assigned", "out", "rescheduled"].includes(item.status);
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E4E7EE] bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-data text-base font-bold text-[#0A2463]">
                        {item.shipment?.tracking_no ?? "HMS Parcel"}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {item.shipment?.freight_mode === "air" ? "Air freight" : "Sea freight"}
                        {item.planned_for ? ` · Planned ${item.planned_for}` : ""}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {rec ? (
                    <div className="rounded-lg bg-[#F7F9FC] p-3 text-sm space-y-1">
                      <p className="font-semibold text-[#0E1A33]">{rec.full_name}</p>
                      <p className="flex items-start gap-1.5 text-xs text-[#56627A]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#C9A24B]" aria-hidden="true" />
                        <span>
                          {rec.address_line}, {rec.city}
                          {rec.landmark ? ` (${rec.landmark})` : ""}
                        </span>
                      </p>
                      <p className="font-data text-xs text-[#0A2463]">{rec.phone}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#56627A]">Recipient details not linked yet.</p>
                  )}

                  {item.failure_reason ? (
                    <p className="text-xs text-[#B3141F]">
                      Last attempt: {item.failure_reason.replaceAll("_", " ")}
                      {item.reschedule_note ? ` — ${item.reschedule_note}` : ""}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#EEF1F6]">
                  {rec?.phone ? (
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`tel:${rec.phone}`}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${sanitizeWhatsApp(rec.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#1E6B3A] hover:bg-[#EDF3EC] transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  ) : null}

                  {isActionable ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "out" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => startDelivery(item.id)}
                          className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0A2463] px-3 text-xs font-semibold text-white hover:bg-[#13337D] disabled:opacity-60 cursor-pointer"
                        >
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{busyId === item.id ? "Updating…" : "Start delivery"}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => openCompleteModal(item)}
                        className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#1E6B3A] px-3 text-xs font-semibold text-white hover:bg-[#17552E] disabled:opacity-60 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm POD</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => openFailModal(item)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#F3D1D3] bg-[#FDF2F2] px-3 text-xs font-semibold text-[#B3141F] hover:bg-[#FDEBEC] disabled:opacity-60 cursor-pointer"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Failed</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirm POD Modal */}
      {completing ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm proof of delivery"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061538]/55 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E7EE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF1F6]">
              <div>
                <h2 className="font-display text-lg text-[#0A2463]">Confirm Handover (POD)</h2>
                <p className="font-data text-xs text-[#64748B]">
                  {completing.shipment?.tracking_no}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompleting(null)}
                aria-label="Close dialog"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F5F7FB] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form noValidate onSubmit={submitComplete} className="mt-4 space-y-4">
              <div>
                <FieldLabel htmlFor="pod-name" required>
                  Received by (full name)
                </FieldLabel>
                <TextInput
                  id="pod-name"
                  value={podName}
                  onChange={(e) => {
                    setPodName(e.target.value);
                    if (podErrors.recipientName) setPodErrors((p) => ({ ...p, recipientName: "" }));
                  }}
                  error={podErrors.recipientName}
                />
              </div>
              <div>
                <FieldLabel htmlFor="pod-phone" required>
                  Recipient phone
                </FieldLabel>
                <TextInput
                  id="pod-phone"
                  value={podPhone}
                  onChange={(e) => {
                    setPodPhone(e.target.value);
                    if (podErrors.recipientPhone) setPodErrors((p) => ({ ...p, recipientPhone: "" }));
                  }}
                  error={podErrors.recipientPhone}
                />
              </div>
              <div>
                <FieldLabel htmlFor="pod-note">Handover note (optional)</FieldLabel>
                <TextInput
                  id="pod-note"
                  value={podNote}
                  onChange={(e) => setPodNote(e.target.value)}
                  placeholder="e.g. Left with sister at East Legon gate"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setCompleting(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={busyId === completing.id}>
                  Save handover
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Report Failed Attempt Modal */}
      {failing ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report failed delivery attempt"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061538]/55 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E7EE] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF1F6]">
              <div>
                <h2 className="font-display text-lg text-[#B3141F]">Report Failed Attempt</h2>
                <p className="font-data text-xs text-[#64748B]">
                  {failing.shipment?.tracking_no}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFailing(null)}
                aria-label="Close dialog"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F5F7FB] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form noValidate onSubmit={submitFail} className="mt-4 space-y-4">
              <div>
                <FieldLabel htmlFor="fail-reason" required>
                  Reason
                </FieldLabel>
                <SelectInput
                  id="fail-reason"
                  value={failReason}
                  onChange={(e) =>
                    setFailReason(
                      e.target.value as "not_home" | "wrong_address" | "refused" | "other"
                    )
                  }
                >
                  <option value="not_home">Recipient not available / phone unreachable</option>
                  <option value="wrong_address">Address or landmark unclear</option>
                  <option value="refused">Recipient refused parcel</option>
                  <option value="other">Other reason</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="fail-note" required>
                  Note for Ghana dispatch
                </FieldLabel>
                <TextInput
                  id="fail-note"
                  value={failNote}
                  onChange={(e) => {
                    setFailNote(e.target.value);
                    if (failErrors.note) setFailErrors((p) => ({ ...p, note: "" }));
                  }}
                  placeholder="e.g. Called twice, asked to re-deliver tomorrow 10am"
                  error={failErrors.note}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setFailing(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={busyId === failing.id}>
                  Log failed attempt
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
