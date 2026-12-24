import Link from "next/link";
import { formatMoney } from "@hms/types";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function AccountQuotesPage() {
  const supabase = await createServerSupabase();
  const { data: quotes } = await supabase
    .from("quotes")
    .select("id, ref, origin_city, destination_city, status, price_minor, currency, expires_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-[#0A2463]">Your quotes</h1>
        <Link href="/quote" className="rounded-[6px] bg-[#B3141F] px-4 py-2 text-sm font-semibold text-white">
          Request quote
        </Link>
      </div>
      <div className="mt-6 space-y-3">
        {!quotes || quotes.length === 0 ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 text-sm text-[#56627A]">
            No quote requests linked to your account yet.
          </div>
        ) : (
          quotes.map((q) => (
            <div key={q.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-data text-sm text-[#0A2463]">{q.ref}</p>
                <p className="text-sm text-[#0E1A33]">{q.origin_city} → {q.destination_city}</p>
              </div>
              <div className="text-right">
                {q.price_minor !== null && q.currency ? (
                  <p className="font-data font-semibold text-[#0A2463]">
                    {formatMoney(q.price_minor, q.currency)}
                  </p>
                ) : null}
                <p className="font-condensed text-xs uppercase text-[#56627A]">{q.status}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
