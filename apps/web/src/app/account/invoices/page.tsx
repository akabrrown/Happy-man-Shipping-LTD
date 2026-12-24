import Link from "next/link";
import { formatMoney } from "@hms/types";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function AccountInvoicesPage() {
  const supabase = await createServerSupabase();
  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, number, currency, status, total_minor, issued_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <h1 className="font-display text-3xl text-[#0A2463]">Invoices &amp; payments</h1>
      <div className="mt-6 space-y-3">
        {!invoices || invoices.length === 0 ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 text-sm text-[#56627A]">
            No issued invoices yet.
          </div>
        ) : (
          invoices.map((inv) => (
            <div key={inv.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-data text-base text-[#0A2463]">{inv.number ?? "Draft"}</p>
                <p className="font-condensed text-xs uppercase text-[#56627A]">{inv.status}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-data font-semibold text-[#0A2463]">
                  {formatMoney(inv.total_minor, inv.currency)}
                </span>
                {inv.status === "issued" || inv.status === "part_paid" ? (
                  <Link
                    href={`/account/pay/${inv.id}`}
                    className="rounded-[6px] bg-[#B3141F] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Pay online
                  </Link>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
