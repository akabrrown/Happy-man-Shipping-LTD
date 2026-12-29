import Link from "next/link";
import { ArrowRight, CalendarClock, Plane, Plus, Ship } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { createServerSupabase } from "@/lib/supabase-server";
import { QuotePortalActions } from "@/components/QuotePortalActions";

const QUOTE_STATUS_STYLE: Record<string, { badge: string; label: string }> = {
  new: { badge: "bg-[#EEF2F8] text-[#0A2463]", label: "New request" },
  in_review: { badge: "bg-[#EEF2F8] text-[#0A2463]", label: "In review" },
  awaiting_approval: { badge: "bg-[#EEF2F8] text-[#0A2463]", label: "Awaiting approval" },
  sent: { badge: "bg-[#FBF3DB] text-[#956400]", label: "Ready to accept" },
  accepted: { badge: "bg-[#EDF3EC] text-[#1E6B3A]", label: "Accepted" },
  converted: { badge: "bg-[#EDF3EC] text-[#1E6B3A]", label: "Booked" },
  rejected: { badge: "bg-[#FDEBEC] text-[#9F2F2D]", label: "Declined" },
  expired: { badge: "bg-[#F2F4F8] text-[#56627A]", label: "Expired" },
};

export default async function AccountQuotesPage() {
  const supabase = await createServerSupabase();
  const { data: quotes } = await supabase
    .from("quotes")
    .select(
      "id, ref, origin_city, destination_city, freight_mode, item_description, status, price_minor, currency, price_note, expires_at, created_at"
    )
    .order("created_at", { ascending: false });

  const list = quotes ?? [];
  const awaitingCount = list.filter((q: any) =>
    ["new", "in_review", "awaiting_approval"].includes(q.status)
  ).length;
  const readyCount = list.filter((q: any) => q.status === "sent").length;
  const bookedCount = list.filter((q: any) =>
    ["accepted", "converted"].includes(q.status)
  ).length;

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Shipping quotes
          </h1>
          <p className="text-sm text-[#56627A]">
            Review itemised UK-to-Ghana freight quotes and convert them into bookings.
          </p>
        </div>
        <Link
          href="/quote"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform] shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Request quote</span>
        </Link>
      </header>

      {/* Unified Summary Strip */}
      <div className="grid grid-cols-3 rounded-[12px] border border-[#E4E7EE] bg-white divide-x divide-[#EEF1F6]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">In review</p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#0A2463]">
            {awaitingCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">Ready to accept</p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#956400]">
            {readyCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#56627A]">Booked</p>
          <p className="mt-1 font-data text-2xl font-semibold tabular-nums text-[#1E6B3A]">
            {bookedCount}
          </p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-[520px]">
            <h2 className="font-display text-xl text-[#0A2463]">
              No quotes linked to your account yet
            </h2>
            <p className="text-sm text-[#56627A]">
              Request an itemised sea or air freight price for barrels, boxes, appliances, or commercial cargo.
            </p>
          </div>

          <ol className="grid gap-5 border-t border-[#EEF1F6] pt-5 sm:grid-cols-3">
            {[
              { step: "01", title: "Describe cargo", body: "List barrels, boxes, or UK store items with pickup town." },
              { step: "02", title: "Receive pricing", body: "Our team sends a clear GBP or GHS quote within 4 working hours." },
              { step: "03", title: "Accept & book", body: "Confirm online to schedule collection or LU7 9HL drop-off." },
            ].map((item) => (
              <li key={item.step} className="space-y-1">
                <p className="font-data text-xs font-semibold text-[#0A2463]">
                  {item.step} · {item.title}
                </p>
                <p className="text-xs leading-relaxed text-[#56627A]">{item.body}</p>
              </li>
            ))}
          </ol>

          <div>
            <Link
              href="/quote"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
            >
              <span>Request a custom quote</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {list.map((q: any) => {
            const style = QUOTE_STATUS_STYLE[q.status] ?? {
              badge: "bg-[#EEF2F8] text-[#0A2463]",
              label: String(q.status).replace("_", " "),
            };
            const isAir = q.freight_mode === "air";

            return (
              <article key={q.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-data text-base font-semibold text-[#0A2463]">
                        {q.ref}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                      >
                        {style.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#4A5568]">
                        {isAir ? (
                          <Plane className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Ship className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{q.freight_mode}</span>
                      </span>
                    </div>

                    <p className="inline-flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0E1A33]">
                      <span>{q.origin_city}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#8A94A6]" aria-hidden="true" />
                      <span>{q.destination_city}</span>
                    </p>

                    <p className="text-xs leading-relaxed text-[#56627A] line-clamp-2">
                      {q.item_description}
                    </p>
                  </div>

                  <div className="text-right min-w-[130px]">
                    {q.price_minor !== null && q.currency ? (
                      <>
                        <p className="text-[11px] text-[#56627A]">Quoted total</p>
                        <p className="font-data text-xl font-semibold tabular-nums text-[#0A2463]">
                          {formatMoney(q.price_minor, q.currency as CurrencyCode)}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs font-medium text-[#56627A]">
                        Pricing in progress
                      </p>
                    )}
                    {q.expires_at ? (
                      <p className="mt-1 inline-flex items-center justify-end gap-1 text-[11px] tabular-nums text-[#56627A]">
                        <CalendarClock className="h-3 w-3" aria-hidden="true" />
                        <span>Valid to {q.expires_at.slice(0, 10)}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {q.price_note ? (
                  <p className="border-t border-[#F0F2F7] pt-3 text-xs text-[#4A5568]">
                    <strong className="font-semibold text-[#0E1A33]">Pricing note: </strong>
                    {q.price_note}
                  </p>
                ) : null}

                <QuotePortalActions
                  quoteId={q.id}
                  status={q.status}
                  expiresAt={q.expires_at}
                />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
