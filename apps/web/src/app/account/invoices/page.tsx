import { createServerSupabase } from "@/lib/supabase-server";
import Link from "next/link";
import { FileText } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@hms/types";
import { AlertPanel } from "@hms/ui";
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
    shipment?: { id: string; tracking_no: string } | Array<{ id: string; tracking_no: string }> | null;
  }> = [];
  const balanceMap = new Map<string, { paid_minor: number; balance_minor: number }>();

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

  return (
    <div className="space-y-6">
      <div>
        <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
          Billing &amp; Receipts
        </p>
        <h1 className="font-display text-3xl text-[#0A2463]">Invoices &amp; payments</h1>
      </div>

      {sp.paid === "1" ? (
        <AlertPanel tone="good" title="Payment submitted">
          Thank you — your payment confirmation has been received. Your invoice status updates automatically as soon as the gateway webhook settles.
        </AlertPanel>
      ) : null}

      {invoices.length === 0 ? (
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-8 text-sm text-[#56627A]">
          No issued invoices yet. Once your cargo is weighed and invoiced by our UK or Ghana branch, your itemised statement and online payment options will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => {
            const ship = Array.isArray(inv.shipment) ? inv.shipment[0] : inv.shipment;
            const bal = balanceMap.get(inv.id);
            const paidMinor = bal?.paid_minor ?? (inv.status === "paid" ? inv.total_minor : 0);
            const balanceMinor = bal?.balance_minor ?? Math.max(inv.total_minor - paidMinor, 0);
            const canPay =
              (inv.status === "issued" || inv.status === "part_paid") && balanceMinor > 0;

            return (
              <div
                key={inv.id}
                className="rounded-[12px] border border-[#D8DCE6] bg-white p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="font-data text-base font-semibold text-[#0A2463]">
                      {inv.number ?? "Issued Invoice"}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-condensed text-[11px] font-semibold uppercase ${
                        inv.status === "paid"
                          ? "bg-[#1E6B3A]/15 text-[#1E6B3A]"
                          : inv.status === "void"
                          ? "bg-[#D8DCE6] text-[#56627A]"
                          : "bg-[#C9A24B]/20 text-[#0E1A33]"
                      }`}
                    >
                      {inv.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#56627A]">
                    {ship ? (
                      <Link
                        href={`/account/shipments/${ship.id}`}
                        className="font-data font-medium underline text-[#0A2463] hover:text-[#B3141F]"
                      >
                        Shipment {ship.tracking_no}
                      </Link>
                    ) : null}
                    {inv.issued_at ? (
                      <span className="tabular-nums">Issued {inv.issued_at.slice(0, 10)}</span>
                    ) : null}
                    {inv.due_at && canPay ? (
                      <span className="tabular-nums">Due {inv.due_at.slice(0, 10)}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right tabular-nums">
                    <p className="font-data text-lg font-semibold text-[#0A2463]">
                      {formatMoney(canPay ? balanceMinor : inv.total_minor, inv.currency)}
                    </p>
                    {paidMinor > 0 && canPay ? (
                      <p className="text-[11px] text-[#56627A]">
                        Paid {formatMoney(paidMinor, inv.currency)} of{" "}
                        {formatMoney(inv.total_minor, inv.currency)}
                      </p>
                    ) : null}
                  </div>

                  <a
                    href={`/api/v1/invoices/${inv.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#D8DCE6] bg-white px-3.5 text-xs font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Invoice PDF</span>
                  </a>

                  {canPay ? (
                    <Link
                      href={`/account/pay/${inv.id}`}
                      className="inline-flex min-h-[40px] items-center rounded-[8px] bg-[#B3141F] px-4 text-xs font-semibold text-white hover:bg-[#8E0E17]"
                    >
                      Pay balance
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
