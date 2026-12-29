"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, MessageSquare, Send } from "lucide-react";
import { AlertPanel, Button, TextareaInput } from "@hms/ui";

export interface AdminTicketMessage {
  id: string;
  author_kind: "customer" | "staff" | "system";
  body: string;
  created_at: string;
}

export interface AdminTicketRow {
  id: string;
  ref: string;
  category: string;
  status: "open" | "pending_customer" | "resolved" | "closed";
  created_at: string;
  ticket_messages?: AdminTicketMessage[];
}

export function TicketDeskManager({ initialTickets }: { initialTickets: AdminTicketRow[] }) {
  const [tickets, setTickets] = React.useState<AdminTicketRow[]>(initialTickets);
  const [openId, setOpenId] = React.useState<string | null>(initialTickets[0]?.id ?? null);
  const [replyText, setReplyText] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  async function sendReply(ticketId: string, status?: AdminTicketRow["status"]) {
    if (!status && replyText.trim().length < 2) {
      setNotice({ tone: "problem", text: "Enter a reply message first." });
      return;
    }
    setBusyId(ticketId);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/admin/tickets/${encodeURIComponent(ticketId)}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: status ? undefined : replyText.trim(),
          status,
        }),
      });
      const data = await res.json();
      setBusyId(null);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not update ticket." });
        return;
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: data.status ?? t.status,
                ticket_messages: data.message
                  ? [...(t.ticket_messages ?? []), data.message]
                  : t.ticket_messages,
              }
            : t
        )
      );
      if (!status) setReplyText("");
      setNotice({
        tone: "good",
        text: status ? `Ticket marked ${status.replace("_", " ")}.` : "Reply sent to customer.",
      });
    } catch {
      setBusyId(null);
      setNotice({ tone: "problem", text: "Network error updating ticket." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E4E7EE] pb-5">
        <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">Support inbox</h1>
        <p className="mt-1 text-sm text-[#56627A]">
          Respond to customer shipment queries, damage reports, and payment questions.
        </p>
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Updated" : "Error"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {tickets.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 space-y-1.5">
          <h2 className="font-display text-xl text-[#0A2463]">Inbox clear</h2>
          <p className="text-sm text-[#56627A]">
            No customer support tickets have been opened yet. When customers submit a query from their portal, it appears here for staff reply.
          </p>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {tickets.map((t) => {
            const isOpen = openId === t.id;
            const msgs = (t.ticket_messages ?? [])
              .slice()
              .sort((a, b) => a.created_at.localeCompare(b.created_at));

            return (
              <article key={t.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : t.id)}
                  className="flex w-full items-center justify-between gap-3 p-5 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-data text-sm font-semibold text-[#0A2463]">{t.ref}</span>
                      <span className="rounded-full bg-[#EEF2F8] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#0A2463]">
                        {t.status.replace("_", " ")}
                      </span>
                      <span className="text-xs capitalize text-[#56627A]">
                        · {t.category.replace("_", " ")}
                      </span>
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
                      className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isOpen ? (
                  <div className="border-t border-[#EEF1F6] bg-[#FAFBFD] p-5 space-y-4">
                    <div className="space-y-2.5">
                      {msgs.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-[10px] p-3.5 text-sm ${
                            m.author_kind === "staff"
                              ? "bg-[#0A2463] text-white ml-6"
                              : "border border-[#E4E7EE] bg-white text-[#0E1A33] mr-6"
                          }`}
                        >
                          <p className="text-[11px] opacity-75 mb-1 font-semibold uppercase">
                            {m.author_kind} · {m.created_at.slice(0, 16).replace("T", " ")} UTC
                          </p>
                          <p className="whitespace-pre-line">{m.body}</p>
                        </div>
                      ))}
                    </div>

                    {t.status !== "closed" ? (
                      <form
                        noValidate
                        onSubmit={(e) => {
                          e.preventDefault();
                          void sendReply(t.id);
                        }}
                        className="space-y-3 border-t border-[#EEF1F6] pt-3"
                      >
                        <TextareaInput
                          rows={2}
                          placeholder="Write a staff reply to the customer…"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button type="submit" variant="primary" loading={busyId === t.id}>
                            <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                            Send reply
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busyId === t.id}
                            onClick={() => void sendReply(t.id, "resolved")}
                          >
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                            Mark resolved
                          </Button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
