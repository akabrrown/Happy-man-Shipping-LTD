import Link from "next/link";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { createServerSupabase } from "@/lib/supabase-server";
import { QuotePortalActions } from "@/components/QuotePortalActions";

const QUOTE_STATUS_BADGE: Record<string, string> = {
  new: "bg-[#EEF2F8] text-[#0A2463]",
  in_review: "bg-[#EEF2F8] text-[#0A2463]",
  awaiting_approval: "bg-[#EEF2F8] text-[#0A2463]",
  sent: "bg-[#C9A24B]/20 text-[#0E1A33]",
  accepted: "bg-[#1E6B3A]/15 text-[#1E6B3A]",
  converted: "bg-[#1E6B3A]/15 text-[#1E6B3A]",
  rejected: "bg-[#B3141F]/12 text-[#B3141F]",
  expired: "bg-[#D8DCE6] text-[#56627A]",
};

export default async function AccountQuotesPage() {
  const supabase = await createServerSupabase();
  const { data: quotes } = await supabase
    .from("quotes")
    .select(
      "id, ref, origin_city, destination_city, freight_mode, item_description, status, price_minor, currency, price_note, expires_at, created_at"
    )
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
            Custom Pricing
          </p>
          <h1 className="font-display text-3xl text-[#0A2463]">Your quotes</h1>
        </div>
        <Link
          href="/quote"
          className="inline-flex min-h-[42px] items-center rounded-[8px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8E0E17]"
        >
          Request quote
        </Link>
      </div>

      {!quotes || quotes.length === 0 ? (
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-display text-xl text-[#0A2463]">No quote requests linked to your account yet</p>
          <p className="mt-1.5 text-sm text-[#56627A]">
            Tell us what you are sending from the UK to Ghana and our team will send an itemised quote directly to your account and email.
          </p>
          <Link
            href="/quote"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[8px] bg-[#B3141F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E0E17]"
          >
            Request a custom quote
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map((q: any) => (
            <div
              key={q.id}
              className="rounded-[12px] border border-[#D8DCE6] bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-data text-base font-semibold text-[#0A2463]">{q.ref}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-condensed text-[11px] font-semibold uppercase ${
                        QUOTE_STATUS_BADGE[q.status] ?? "bg-[#EEF2F8] text-[#0A2463]"
                      }`}
                    >
                      {q.status.replace("_", " ")}
                    </span>
                    <span className="text-xs uppercase text-[#56627A]">· {q.freight_mode} freight</span>
                  </div>
                  <p className="text-sm font-semibold text-[#0E1A33]">
                    {q.origin_city} → {q.destination_city}
                  </p>
                  <p className="text-xs text-[#56627A] line-clamp-2">{q.item_description}</p>
                </div>

                <div className="text-right">
                  {q.price_minor !== null && q.currency ? (
                    <p className="font-data text-xl font-semibold tabular-nums text-[#0A2463]">
                      {formatMoney(q.price_minor, q.currency as CurrencyCode)}
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-[#56627A]">Awaiting review</p>
                  )}
                  {q.expires_at ? (
                    <p className="mt-0.5 text-[11px] tabular-nums text-[#56627A]">
                      Valid until {q.expires_at.slice(0, 10)}
                    </p>
                  ) : null}
                </div>
              </div>

              {q.price_note ? (
                <p className="rounded-[8px] bg-[#FAF7F0] px-3.5 py-2.5 text-xs text-[#0E1A33]">
                  <strong className="font-semibold text-[#0A2463]">Pricing note:</strong> {q.price_note}
                </p>
              ) : null}

              <QuotePortalActions
                quoteId={q.id}
                status={q.status}
                expiresAt={q.expires_at}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
