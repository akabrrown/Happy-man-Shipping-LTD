"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Phone, RefreshCw } from "lucide-react";
import { flushRiderQueue, listQueuedActions } from "@/lib/offline-queue";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { RiderInstallButton } from "@/components/RiderPwaControls";

interface DeliveryCard {
  id: string;
  status: string;
  shipment: {
    id: string;
    tracking_no: string;
    recipient: {
      full_name: string;
      phone: string;
      address_line: string;
      city: string;
      landmark: string | null;
    } | null;
  } | null;
}

export default function RiderTodayPage() {
  const router = useRouter();
  const [tab, setTab] = React.useState<"todo" | "done">("todo");
  const [items, setItems] = React.useState<DeliveryCard[]>([]);
  const [queuedCount, setQueuedCount] = React.useState(0);
  const [syncing, setSyncing] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    const q = await listQueuedActions().catch(() => []);
    setQueuedCount(q.length);

    try {
      setLoadError(null);
      const supabase = createBrowserSupabase();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("delivery_assignments")
        .select(
          "id, status, shipment:shipments(id, tracking_no, recipient:recipients(full_name, phone, address_line, city, landmark))"
        )
        .eq("rider_id", user.id)
        .order("sequence", { ascending: true });
      if (error) {
        setLoadError(error.message);
        return;
      }
      if (data) setItems(data as unknown as DeliveryCard[]);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load deliveries right now."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  React.useEffect(() => {
    void loadData();
    const onOnline = () => {
      void flushRiderQueue().then(() => loadData());
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [loadData]);

  async function manualSync() {
    setSyncing(true);
    await flushRiderQueue();
    await loadData();
    setSyncing(false);
  }

  const visible = items.filter((d) =>
    tab === "todo" ? d.status !== "delivered" && d.status !== "cancelled" : d.status === "delivered"
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-[#061538] text-white px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-lg font-bold">Today&apos;s Deliveries</p>
          <p className="text-xs text-[#C9A24B]">
            {queuedCount > 0 ? `${queuedCount} saved on phone (waiting to sync)` : "All synced"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RiderInstallButton />
          <button
            type="button"
            onClick={manualSync}
            aria-label="Sync offline queue"
            className="flex h-11 items-center gap-1.5 rounded-[6px] bg-[#0A2463] px-3 text-sm font-semibold cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="flex h-11 w-11 items-center justify-center rounded-[6px] bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 bg-white border-b border-[#D8DCE6]">
        <button
          type="button"
          onClick={() => setTab("todo")}
          className={`min-h-[48px] font-semibold text-base ${
            tab === "todo" ? "border-b-4 border-[#B3141F] text-[#0A2463]" : "text-[#56627A]"
          }`}
        >
          To do
        </button>
        <button
          type="button"
          onClick={() => setTab("done")}
          className={`min-h-[48px] font-semibold text-base ${
            tab === "done" ? "border-b-4 border-[#1E6B3A] text-[#0A2463]" : "text-[#56627A]"
          }`}
        >
          Done
        </button>
      </div>

      <main className="flex-1 p-4 space-y-3">
        {loadError ? (
          <div
            role="alert"
            className="rounded-[8px] border border-[#B3141F] bg-white p-4 text-sm text-[#B3141F]"
          >
            {loadError}
          </div>
        ) : null}
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <div className="h-28 rounded-[8px] border border-[#D8DCE6] bg-white/70 animate-pulse" />
            <div className="h-28 rounded-[8px] border border-[#D8DCE6] bg-white/70 animate-pulse" />
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 text-center text-sm text-[#56627A]">
            No deliveries in this list.
          </div>
        ) : (
          visible.map((d) => {
            const rec = d.shipment?.recipient;
            return (
              <div key={d.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-data text-base font-semibold text-[#0A2463]">
                    {d.shipment?.tracking_no ?? "HMS"}
                  </p>
                  <span className="text-xs font-bold uppercase text-[#56627A]">{d.status}</span>
                </div>
                {rec ? (
                  <div className="text-sm">
                    <p className="font-semibold text-[#0E1A33]">{rec.full_name}</p>
                    <p className="text-[#56627A]">
                      {rec.address_line}, {rec.city}
                      {rec.landmark ? ` (${rec.landmark})` : ""}
                    </p>
                  </div>
                ) : null}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {rec ? (
                    <a
                      href={`tel:${rec.phone}`}
                      className="flex min-h-[48px] items-center justify-center gap-1 rounded-[6px] border border-[#D8DCE6] text-sm font-semibold text-[#0A2463]"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call</span>
                    </a>
                  ) : null}
                  {rec ? (
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(`${rec.address_line} ${rec.city} Ghana`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[48px] items-center justify-center gap-1 rounded-[6px] border border-[#D8DCE6] text-sm font-semibold text-[#0A2463]"
                    >
                      <MapPin className="h-4 w-4" />
                      <span>Map</span>
                    </a>
                  ) : null}
                  <Link
                    href={`/delivery/${d.id}/handover`}
                    className="flex min-h-[48px] items-center justify-center rounded-[6px] bg-[#B3141F] text-sm font-semibold text-white"
                  >
                    Deliver
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
