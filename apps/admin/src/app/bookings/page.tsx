import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { BookingApproveButtons } from "@/components/BookingApproveButtons";

export default async function AdminBookingsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const { data: bookings } = await supabase
    .from("bookings")
    .select("id, ref, sender_name, sender_phone, collection_method, freight_mode, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = bookings ?? [];

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
          <div>
            <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
              Bookings approval queue
            </h1>
            <p className="mt-1 text-sm text-[#56627A]">
              Approve submitted bookings to generate HMS tracking numbers and notify customers.
            </p>
          </div>
          <Link
            href="/intake/new"
            className="inline-flex min-h-[38px] items-center rounded-[8px] bg-[#0A2463] px-3.5 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
          >
            Log walk-in intake
          </Link>
        </header>

        {rows.length === 0 ? (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-8 space-y-1.5">
            <h2 className="font-display text-xl text-[#0A2463]">No bookings awaiting review</h2>
            <p className="text-sm text-[#56627A]">
              Customer bookings submitted from `/book` appear here for staff approval before UK pickup or drop-off.
            </p>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
            {rows.map((b: any) => (
              <div key={b.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-data text-sm font-semibold text-[#0A2463]">{b.ref}</p>
                  <p className="font-semibold text-[#0E1A33]">
                    {b.sender_name} · <span className="font-data text-xs">{b.sender_phone}</span>
                  </p>
                  <p className="text-xs text-[#56627A] uppercase mt-0.5">
                    {b.freight_mode} · {b.collection_method} · Status: {b.status}
                  </p>
                </div>
                {b.status === "submitted" ? <BookingApproveButtons bookingId={b.id} /> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
