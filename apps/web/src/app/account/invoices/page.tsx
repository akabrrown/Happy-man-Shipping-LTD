import Link from "next/link";
import { CheckCircle2, CreditCard, FileText, Package } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { AlertPanel } from "@hms/ui";
import { createServerSupabase } from "@/lib/supabase-server";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export default async function AccountInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await requireAuthenticatedCustomer();

  let invoices: Array<{
    id: string;
    number: string | null;
    currency: CurrencyCode;
    status: string;
    total_minor: number;
    issued_at: string | null;
    due_at: string | null;
    shipment?:
      | { id: string; tracking_no: string }
      | Array<{ id: string; tracking_no: string }>
      | null;
  }> = [];
  const balanceMap = new Map<
    string,
    { paid_minor: number; balance_minor: number }
  >();

  if (ctx) {
    const supabase = await createServerSupabase();
    const [{ data: invRows }, { data: balRows }] = await Promise.all([
      supabase
        .from("invoices")
        .select(
          "id, number, currency, status, total_minor, issued_at, due_at, shipment:shipments(id, tracking_no)"
        )
        .eq("customer_id", ctx.customer.id)
        .neq("status", "draft")
        .order("created_at", { ascending: false }),
      supabase
        .from("invoice_balances")
        .select("invoice_id, paid_minor, balance_minor")
        .eq("customer_id", ctx.customer.id),
    ]);

    invoices = (invRows ?? []) as typeof invoices;
    for (const b of balRows ?? []) {
      balanceMap.set(b.invoice_id, {
        paid_minor: Number(b.paid_minor ?? 0),
        balance_minor: Number(b.balance_minor ?? 0),
      });
    }
  }

  const outstandingByCurrency = new Map<CurrencyCode, number>();
  let openInvoiceCount = 0;

  for (const inv of invoices) {
    const bal = balanceMap.get(inv.id);
    const paidMinor =
      bal?.paid_minor ?? (inv.status === "paid" ? inv.total_minor : 0);
    const balanceMinor =
      bal?.balance_minor ?? Math.max(inv.total_minor - paidMinor, 0);
    if (
      (inv.status === "issued" || inv.status === "part_paid") &&
      balanceMinor > 0
    ) {
      openInvoiceCount += 1;
      outstandingByCurrency.set(
        inv.currency,
        (outstandingByCurrency.get(inv.currency) ?? 0) + balanceMinor
      );
    }
  }

  const outstandingEntries = Array.from(outstandingByCurrency.entries());

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Invoices &amp; payments
          </h1>
          <p className="text-sm text-[#56627A]">
            Download official PDF statements and settle balances via Paystack Mobile Money or Stripe.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs font-medium text-[#56627A]">Balance due</p>
          {outstandingEntries.length === 0 ? (
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E6B3A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>All settled</span>
            </p>
          ) : (
            <div className="mt-0.5 tabular-nums">
              {outstandingEntries.map(([currency, amount]) => (
                <p key={currency} className="font-data text-2xl font-semibold text-[#0A2463]">
                  {formatMoney(amount, currency)}
                </p>
              ))}
            </div>
          )}
          <p className="text-[11px] text-[#56627A] tabular-nums">
            {openInvoiceCount} open · {invoices.length} statement{invoices.length === 1 ? "" : "s"}
          </p>
        </div>
      </header>

      {sp.paid === "1" ? (
        <AlertPanel tone="good" title="Payment submitted">
          Your payment confirmation has been received. Invoice status updates automatically once the gateway settles.
        </AlertPanel>
      ) : null}

      {invoices.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 sm:p-8 space-y-1.5">
          <h2 className="font-display text-xl text-[#0A2463]">No issued invoices yet</h2>
          <p className="text-sm text-[#56627A] max-w-[520px]">
            Once your cargo is weighed and booked at our UK or Ghana branch, your itemised statement, PDF receipt, and Mobile Money / Card payment link will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
          {invoices.map((inv) => {
            const ship = Array.isArray(inv.shipment) ? inv.shipment[0] : inv.shipment;
            const bal = balanceMap.get(inv.id);
            const paidMinor =
              bal?.paid_minor ?? (inv.status === "paid" ? inv.total_minor : 0);
            const balanceMinor =
              bal?.balance_minor ?? Math.max(inv.total_minor - paidMinor, 0);
            const canPay =
              (inv.status === "issued" || inv.status === "part_paid") &&
              balanceMinor > 0;
            const pctPaid =
              inv.total_minor > 0
                ? Math.min(100, Math.round((paidMinor / inv.total_minor) * 100))
                : 0;

            return (
              <article
                key={inv.id}
                className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-data text-base font-semibold text-[#0A2463]">
                      {inv.number ?? "Issued Invoice"}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        inv.status === "paid"
                          ? "bg-[#EDF3EC] text-[#1E6B3A]"
                          : inv.status === "void"
                          ? "bg-[#F2F4F8] text-[#56627A]"
                          : "bg-[#FBF3DB] text-[#956400]"
                      }`}
                    >
                      {inv.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#56627A]">
                    {ship ? (
                      <Link
                        href={`/account/shipments/${ship.id}`}
                        className="inline-flex items-center gap-1 font-data font-medium text-[#0A2463] hover:text-[#B3141F]"
                      >
                        <Package className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{ship.tracking_no}</span>
                      </Link>
                    ) : null}
                    {inv.issued_at ? (
                      <span className="tabular-nums">Issued {inv.issued_at.slice(0, 10)}</span>
                    ) : null}
                    {inv.due_at && canPay ? (
                      <span className="tabular-nums font-medium text-[#956400]">
                        Due {inv.due_at.slice(0, 10)}
                      </span>
                    ) : null}
                  </div>

                  {inv.status !== "void" && inv.total_minor > 0 ? (
                    <div className="max-w-[280px] pt-1 space-y-1">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#EEF1F6]">
                        <div
                          className={`h-full w-full origin-left rounded-full ${
                            pctPaid >= 100 ? "bg-[#1E6B3A]" : "bg-[#C9A24B]"
                          }`}
                          style={{ transform: `scaleX(${pctPaid / 100})` }}
                        />
                      </div>
                      <p className="text-[11px] tabular-nums text-[#56627A]">
                        {pctPaid >= 100
                          ? "Paid in full"
                          : `${pctPaid}% settled (${formatMoney(paidMinor, inv.currency)} of ${formatMoney(inv.total_minor, inv.currency)})`}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="text-right tabular-nums mr-1">
                    <p className="text-[11px] text-[#56627A]">
                      {canPay ? "Balance due" : "Total"}
                    </p>
                    <p className="font-data text-lg font-semibold text-[#0A2463]">
                      {formatMoney(
                        canPay ? balanceMinor : inv.total_minor,
                        inv.currency
                      )}
                    </p>
                  </div>

                  <a
                    href={`/api/v1/invoices/${inv.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </a>

                  {canPay ? (
                    <Link
                      href={`/account/pay/${inv.id}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#B3141F] px-3.5 text-xs font-semibold text-white hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform]"
                    >
                      <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pay</span>
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
