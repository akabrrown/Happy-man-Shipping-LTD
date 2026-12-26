import { createServerSupabase } from "@/lib/supabase-server";
import Link from "next/link";
import { hashAccessToken } from "@hms/database";
import { StatusChip } from "@hms/ui";

export default async function GuestBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ access?: string }>;
}) {
  const { token: bookingId } = await params;
  const { access } = await searchParams;

  if (!access) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-14">
        <p className="text-sm text-[#B3141F]">Missing guest access token.</p>
      </div>
    );
  }

  const supabase = await createServerSupabase();
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, ref, sender_name, collection_method, status, freight_mode, shipments(tracking_no, status)")
    .eq("id", bookingId)
    .eq("guest_token_hash", hashAccessToken(access))
    .maybeSingle();

  if (!booking) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-14">
        <h1 className="font-display text-2xl text-[#0A2463]">Booking link not found</h1>
      </div>
    );
  }

  const ship = Array.isArray(booking.shipments) ? booking.shipments[0] : booking.shipments;

  return (
    <div className="mx-auto max-w-[720px] px-4 py-12">
      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 md:p-8">
        <p className="font-condensed text-xs text-[#56627A]">GUEST BOOKING {booking.ref}</p>
        <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Hello, {booking.sender_name}</h1>
        {ship ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[6px] bg-[#EEF2F8] p-4 border border-[#D8DCE6]">
            <div>
              <p className="font-condensed text-xs text-[#56627A]">TRACKING NUMBER</p>
              <p className="font-data text-xl text-[#0A2463]">{ship.tracking_no}</p>
            </div>
            <StatusChip status={ship.status} />
          </div>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          {ship ? (
            <Link
              href={`/track/${ship.tracking_no}`}
              className="rounded-[6px] bg-[#0A2463] px-4 py-2 text-sm font-semibold text-white"
            >
              View live tracking
            </Link>
          ) : null}
          <Link
            href="/register"
            className="rounded-[6px] border border-[#D8DCE6] px-4 py-2 text-sm font-semibold text-[#0A2463]"
          >
            Claim booking into an account
          </Link>
        </div>
      </div>
    </div>
  );
}
