"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { Button } from "@hms/ui";

const RECENT_KEY = "hms_recent_tracks_v1";

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

function saveRecent(code: string) {
  try {
    const next = [code, ...loadRecent().filter((c) => c !== code)].slice(0, 3);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function TrackSearchForm({ initialValue = "" }: { initialValue?: string }) {
  const router = useRouter();
  const [value, setValue] = React.useState(initialValue);
  const [recent, setRecent] = React.useState<string[]>([]);

  React.useEffect(() => {
    setRecent(loadRecent());
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = value.trim().toUpperCase();
    if (!cleaned) return;
    saveRecent(cleaned);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div>
      <form noValidate onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="tracking-no-input" className="sr-only">
          Tracking number
        </label>
        <input
          id="tracking-no-input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="HMS-7K3QX9PD2"
          className="flex-1 min-h-[50px] rounded-[0.75rem] border border-[#D8DCE6] bg-white px-4 text-lg font-data text-[#0E1A33] placeholder:text-[#56627A]/60 focus:border-[#0A2463]"
        />
        <Button type="submit" variant="primary" size="lg">
          Track shipment
        </Button>
      </form>

      {recent.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-condensed text-[#56627A]">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Recent:
          </span>
          {recent.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => router.push(`/track/${encodeURIComponent(code)}`)}
              className="rounded-full border border-[#D8DCE6] bg-white px-2.5 py-1 font-data text-xs text-[#0A2463] hover:border-[#0A2463] cursor-pointer"
            >
              {code}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
