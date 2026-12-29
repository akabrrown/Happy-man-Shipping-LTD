"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronDown,
  MessageCircle,
  MessageSquare,
  Package,
  Send,
} from "lucide-react";
import { CreateTicketSchema, ReplyTicketSchema } from "@hms/types";
import {
  AlertPanel,
  Button,
  FieldLabel,
  SelectInput,
  TextareaInput,
} from "@hms/ui";

interface TicketMessageItem {
  id: string;
  author_kind: "customer" | "staff" | "system";
  body: string;
  channel: string;
  created_at: string;
}

interface TicketItem {
  id: string;
  ref: string;
  category: string;
  status: "open" | "pending_customer" | "resolved" | "closed";
  created_at: string;
  shipment?:
    | { id: string; tracking_no: string; status: string }
    | Array<{ id: string; tracking_no: string; status: string }>
    | null;
  ticket_messages?: TicketMessageItem[];
}

interface ShipmentOption {
  id: string;
  tracking_no: string;
  status: string;
  freight_mode: string;
}

const TICKET_STATUS_STYLE: Record<string, string> = {
  open: "bg-[#FBF3DB] text-[#956400]",
  pending_customer: "bg-[#FDEBEC] text-[#9F2F2D]",
  resolved: "bg-[#EDF3EC] text-[#1E6B3A]",
  closed: "bg-[#F2F4F8] text-[#56627A]",
};

function SupportDeskInner() {
  const searchParams = useSearchParams();
  const initialShipmentId = searchParams.get("shipmentId") ?? "";

  const [tickets, setTickets] = React.useState<TicketItem[]>([]);
  const [shipments, setShipments] = React.useState<ShipmentOption[]>([]);
  const [loadingList, setLoadingList] = React.useState(true);
  const [listError, setListError] = React.useState<string | null>(null);

  const [category, setCategory] = React.useState("delay");
  const [shipmentId, setShipmentId] = React.useState(initialShipmentId);
  const [message, setMessage] = React.useState("");
  const [messageError, setMessageError] = React.useState<string | undefined>(
    undefined
  );
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [expandedTicketId, setExpandedTicketId] = React.useState<string | null>(
    null
  );
  const [replyText, setReplyText] = React.useState("");
  const [replyingId, setReplyingId] = React.useState<string | null>(null);
  const [replyError, setReplyError] = React.useState<string | null>(null);

  const loadTickets = React.useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const res = await fetch("/api/v1/tickets");
      const data = await res.json();
      if (!res.ok) {
        setListError(data.error?.message ?? "Could not load support tickets.");
        setLoadingList(false);
        return;
      }
      setTickets(data.tickets ?? []);
      setShipments(data.shipments ?? []);
      setLoadingList(false);
    } catch {
      setListError("Network error while loading support tickets.");
      setLoadingList(false);
    }
  }, []);

  React.useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  React.useEffect(() => {
    if (initialShipmentId) {
      setShipmentId(initialShipmentId);
    }
  }, [initialShipmentId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = CreateTicketSchema.safeParse({
      category,
      shipmentId: shipmentId || undefined,
      message,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setMessageError(
        flat.message?.[0] ?? "Describe the issue in at least 5 characters"
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setMessageError(undefined);
    setSubmittedRef(null);
    try {
      const res = await fetch("/api/v1/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          shipmentId: shipmentId || undefined,
          message,
        }),
      });
      const data = await res.json();
      setSubmitting(false);
      if (!res.ok) {
        setFormError(data.error?.message ?? "Could not create ticket.");
        return;
      }
      setSubmittedRef(data.ref);
      setMessage("");
      await loadTickets();
      if (data.id) setExpandedTicketId(data.id);
    } catch {
      setSubmitting(false);
      setFormError("Network error opening ticket.");
    }
  }

  async function handleReply(e: React.FormEvent, ticketId: string) {
    e.preventDefault();
    const parsed = ReplyTicketSchema.safeParse({ message: replyText });
    if (!parsed.success) {
      setReplyError(
        parsed.error.issues[0]?.message ?? "Enter a reply message."
      );
      return;
    }
    setReplyingId(ticketId);
    setReplyError(null);
    try {
      const res = await fetch(
        `/api/v1/tickets/${encodeURIComponent(ticketId)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: replyText }),
        }
      );
      const data = await res.json();
      setReplyingId(null);
      if (!res.ok) {
        setReplyError(data.error?.message ?? "Could not send reply.");
        return;
      }
      setReplyText("");
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status:
                  t.status === "pending_customer" || t.status === "resolved"
                    ? "open"
                    : t.status,
                ticket_messages: [...(t.ticket_messages ?? []), data.message],
              }
            : t
        )
      );
    } catch {
      setReplyingId(null);
      setReplyError("Network error sending reply.");
    }
  }

  const openCount = tickets.filter(
    (t) => t.status === "open" || t.status === "pending_customer"
  ).length;

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Support desk
          </h1>
          <p className="text-sm text-[#56627A]">
            Open a query linked to a shipment or message our Ghana and UK branches directly.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#F2F4F8] px-3 py-1 text-xs font-semibold text-[#0A2463] tabular-nums shrink-0">
          {openCount} open ticket{openCount === 1 ? "" : "s"}
        </span>
      </header>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: New Ticket + Direct WhatsApp */}
        <div className="lg:col-span-5 space-y-5">
          <form
            noValidate
            onSubmit={handleSubmit}
            className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-4"
          >
            <div className="border-b border-[#EEF1F6] pb-3.5">
              <h2 className="font-display text-lg text-[#0A2463]">
                Open a support ticket
              </h2>
              <p className="text-xs text-[#56627A]">
                Replies appear directly in your thread
              </p>
            </div>

            {submittedRef ? (
              <AlertPanel tone="good" title={`Ticket ${submittedRef} opened`}>
                Our support team has been alerted. Replies appear directly in your ticket thread.
              </AlertPanel>
            ) : null}
            {formError ? (
              <AlertPanel tone="problem" title="Ticket error">
                {formError}
              </AlertPanel>
            ) : null}

            <div className="space-y-4">
              <div>
                <FieldLabel htmlFor="category" required>
                  Topic
                </FieldLabel>
                <SelectInput
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="delay">Transit or delivery delay</option>
                  <option value="damage">Damaged package</option>
                  <option value="missing_item">Missing item</option>
                  <option value="payment">Invoice or payment</option>
                  <option value="other">General enquiry</option>
                </SelectInput>
              </div>

              <div>
                <FieldLabel htmlFor="shipment-select">
                  Related shipment (optional)
                </FieldLabel>
                <SelectInput
                  id="shipment-select"
                  value={shipmentId}
                  onChange={(e) => setShipmentId(e.target.value)}
                >
                  <option value="">Not linked to a specific shipment</option>
                  {shipments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tracking_no} ({s.freight_mode.toUpperCase()})
                    </option>
                  ))}
                </SelectInput>
              </div>

              <div>
                <FieldLabel htmlFor="message" required>
                  How can we help?
                </FieldLabel>
                <TextareaInput
                  id="message"
                  rows={4}
                  minLength={5}
                  maxLength={2000}
                  placeholder="Include package numbers, invoice references, or delivery details…"
                  value={message}
                  error={messageError}
                  onBlur={() => {
                    if (
                      message.trim().length > 0 &&
                      message.trim().length < 5
                    ) {
                      setMessageError(
                        "Describe the issue in at least 5 characters"
                      );
                    }
                  }}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (messageError) setMessageError(undefined);
                    if (formError) setFormError(null);
                  }}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              loading={submitting}
            >
              Submit support ticket
            </Button>
          </form>

          {/* Direct WhatsApp Branch Card */}
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0E1A33]">
              Direct branch WhatsApp
            </h3>
            <p className="text-xs text-[#56627A]">
              Message our Ghana or UK dispatch team with your HMS tracking code.
            </p>
            <div className="grid gap-2">
              <a
                href="https://wa.me/233556121881"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[8px] bg-[#EDF3EC] px-3.5 text-xs font-semibold text-[#1E6B3A] hover:bg-[#DFEBDD] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ghana · +233 55 612 1881</span>
              </a>
              <a
                href="https://wa.me/447414463551"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>UK · +44 7414 463551</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Ticket History & Threads */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg text-[#0A2463]">
            Ticket history ({tickets.length})
          </h2>

          {loadingList ? (
            <div
              className="space-y-3"
              role="status"
              aria-label="Loading ticket history"
            >
              <div className="h-20 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
              <div className="h-20 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
            </div>
          ) : listError ? (
            <div className="space-y-3">
              <AlertPanel tone="problem" title="Could not load tickets">
                {listError}
              </AlertPanel>
              <Button type="button" variant="outline" onClick={loadTickets}>
                Retry
              </Button>
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 space-y-1.5">
              <p className="text-sm font-semibold text-[#0E1A33]">
                No support tickets yet
              </p>
              <p className="text-xs text-[#56627A]">
                Use the form on the left whenever you have a question about a shipment, invoice, or delivery.
              </p>
            </div>
          ) : (
            <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6] overflow-hidden">
              {tickets.map((t) => {
                const ship = Array.isArray(t.shipment)
                  ? t.shipment[0]
                  : t.shipment;
                const msgs = (t.ticket_messages ?? [])
                  .slice()
                  .sort((a, b) => a.created_at.localeCompare(b.created_at));
                const isOpen = expandedTicketId === t.id;

                return (
                  <article key={t.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setExpandedTicketId(isOpen ? null : t.id);
                        setReplyError(null);
                      }}
                      className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-data text-sm font-semibold text-[#0A2463]">
                            {t.ref}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              TICKET_STATUS_STYLE[t.status] ??
                              "bg-[#EEF2F8] text-[#0A2463]"
                            }`}
                          >
                            {t.status.replace("_", " ")}
                          </span>
                          <span className="text-xs capitalize text-[#56627A]">
                            · {t.category.replace("_", " ")}
                          </span>
                          {ship ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2 py-0.5 font-data text-[11px] font-medium text-[#0A2463]">
                              <Package className="h-3 w-3" aria-hidden="true" />
                              {ship.tracking_no}
                            </span>
                          ) : null}
                        </div>
                        {msgs[msgs.length - 1] ? (
                          <p className="text-xs text-[#56627A] line-clamp-1">
                            {msgs[msgs.length - 1]!.body}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-[#56627A]">
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="tabular-nums">{msgs.length}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>

                    {isOpen ? (
                      <div className="border-t border-[#EEF1F6] bg-[#FAFBFD] p-5 space-y-4">
                        <div className="space-y-3">
                          {msgs.map((m) => {
                            const isStaff =
                              m.author_kind === "staff" ||
                              m.author_kind === "system";
                            return (
                              <div
                                key={m.id}
                                className={`rounded-[10px] p-3.5 text-sm ${
                                  isStaff
                                    ? "border border-[#E4E7EE] bg-white text-[#0E1A33] mr-4 sm:mr-10"
                                    : "bg-[#0A2463] text-white ml-4 sm:ml-10"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px] mb-1 opacity-80">
                                  <span className="font-semibold">
                                    {isStaff
                                      ? "Happy Men Shipping Support"
                                      : "You"}
                                  </span>
                                  <span className="font-data tabular-nums">
                                    {m.created_at
                                      .slice(0, 16)
                                      .replace("T", " ")}{" "}
                                    UTC
                                  </span>
                                </div>
                                <p className="whitespace-pre-line leading-relaxed">
                                  {m.body}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {t.status !== "closed" ? (
                          <form
                            noValidate
                            onSubmit={(e) => handleReply(e, t.id)}
                            className="space-y-2.5 pt-2 border-t border-[#EEF1F6]"
                          >
                            {replyError ? (
                              <AlertPanel tone="problem" title="Reply error">
                                {replyError}
                              </AlertPanel>
                            ) : null}
                            <TextareaInput
                              rows={2}
                              minLength={2}
                              maxLength={2000}
                              placeholder="Write a reply to our support team…"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              required
                            />
                            <Button
                              type="submit"
                              variant="primary"
                              loading={replyingId === t.id}
                            >
                              <Send
                                className="mr-1.5 h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Send reply
                            </Button>
                          </form>
                        ) : (
                          <p className="text-xs text-[#56627A]">
                            This ticket is closed. Open a new ticket on the left if you need further help.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AccountSupportPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
          <div className="h-64 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
        </div>
      }
    >
      <SupportDeskInner />
    </React.Suspense>
  );
}
