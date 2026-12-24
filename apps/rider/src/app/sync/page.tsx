"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@hms/ui";
import { flushRiderQueue, listQueuedActions, type QueuedRiderAction } from "@/lib/offline-queue";

export default function RiderSyncPage() {
  const [items, setItems] = React.useState<QueuedRiderAction[]>([]);
  const [syncing, setSyncing] = React.useState(false);

  const load = React.useCallback(async () => {
    const q = await listQueuedActions().catch(() => []);
    setItems(q);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleSync() {
    setSyncing(true);
    await flushRiderQueue();
    await load();
    setSyncing(false);
  }

  return (
    <div className="min-h-screen p-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#0A2463]">Offline Sync Queue</h1>
        <Link href="/today" className="text-sm font-semibold text-[#0A2463] underline">
          Back
        </Link>
      </div>
      <p className="mt-1 text-sm text-[#56627A]">
        Deliveries completed without signal are stored safely on this phone and uploaded here.
      </p>

      <div className="mt-5">
        <Button type="button" variant="primary" size="rider" loading={syncing} onClick={handleSync}>
          <RefreshCw className="h-5 w-5" />
          <span>Sync now ({items.length} pending)</span>
        </Button>
      </div>

      <div className="mt-5 space-y-2.5">
        {items.map((it) => (
          <div key={it.id} className="rounded-[8px] border border-[#D8DCE6] bg-white p-4 text-xs">
            <p className="font-data text-[#0A2463]">{it.id}</p>
            <p className="text-[#56627A] mt-1">Saved at {new Date(it.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
