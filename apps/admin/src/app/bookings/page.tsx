import { redirect } from "next/navigation";
import { getServiceClient } from "@hms/database";
import { AdminShell } from "@/components/AdminShell";
import { getStaffContext } from "@/lib/admin-auth";
import { BookingApproveButtons } from "@/components/BookingApproveButtons";

export default async function AdminBookingsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = getServiceClient();
  const { data: bookings } = await supabase
    .from("bookings")
    .select("id, ref, sender_name, sender_phone, collection_method, freight_mode, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <h1 className="font-display text-3xl text-[#0A2463]">Bookings approval queue</h1>
      <div className="mt-6 space-y-3">
        {(bookings ?? []).map((b) => (
          <div key={b.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-data text-sm text-[#0A2463]">{b.ref}</p>
              <p className="font-semibold text-[#0E1A33]">{b.sender_name} · <span className="font-data text-xs">{b.sender_phone}</span></p>
              <p className="text-xs text-[#56627A] uppercase mt-0.5">
                {b.freight_mode} · {b.collection_method} · Status: {b.status}
              </p>
            </div>
            {b.status === "submitted" ? <BookingApproveButtons bookingId={b.id} /> : null}
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
