"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock, PackageSearch, Send } from "lucide-react";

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

export function HeroDualWidget() {
  const router = useRouter();
  const [tab, setTab] = React.useState<"quote" | "track">("quote");

  // Quick Quote state (progressive disclosure -> hands off pre-filled into /quote)
  const [origin, setOrigin] = React.useState("");
  const [destination, setDestination] = React.useState("");
  const [mode, setMode] = React.useState<"sea" | "air" | "undecided">("sea");

  // Track state
  const [trackingNo, setTrackingNo] = React.useState("");
  const [recent, setRecent] = React.useState<string[]>([]);

  React.useEffect(() => {
    setRecent(loadRecent());
  }, []);

  function handleQuickQuote(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin.trim()) params.set("origin", origin.trim());
    if (destination.trim()) params.set("dest", destination.trim());
    params.set("mode", mode);
    router.push(`/quote?${params.toString()}`);
  }

  function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = trackingNo.trim().toUpperCase();
    if (!cleaned) {
      router.push("/track");
      return;
    }
    saveRecent(cleaned);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="rounded-[1.6rem] bg-white/[0.08] border border-white/20 p-1.5 backdrop-blur-2xl shadow-[0_30px_70px_-20px_rgba(0,0,0,0.55)]">
      <div className="rounded-[calc(1.6rem-0.375rem)] bg-[#061538]/48 border border-white/12 p-5 md:p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
        {/* Frosted Segmented Control */}
        <div
          role="tablist"
          aria-label="Quick actions"
          className="grid grid-cols-2 gap-1 rounded-full bg-white/10 p-1 border border-white/15"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "quote"}
            onClick={() => setTab("quote")}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow] duration-300 cursor-pointer ${
              tab === "quote"
                ? "bg-white text-[#0A2463] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)]"
                : "text-white/80 hover:text-white"
            }`}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick Quote</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "track"}
            onClick={() => setTab("track")}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow] duration-300 cursor-pointer ${
              tab === "track"
                ? "bg-white text-[#0A2463] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.45)]"
                : "text-white/80 hover:text-white"
            }`}
          >
            <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Track</span>
          </button>
        </div>

        {tab === "quote" ? (
          <form noValidate onSubmit={handleQuickQuote} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="hq-origin" className="block text-xs font-semibold text-white/90 mb-1">
                  UK town / postcode
                </label>
                <input
                  id="hq-origin"
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Luton LU7"
                  className="w-full min-h-[46px] rounded-[0.75rem] border border-white/22 bg-white/12 px-3.5 text-base sm:text-sm text-white placeholder:text-white/55 focus:bg-white/20 focus:border-[#C9A24B] focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label htmlFor="hq-dest" className="block text-xs font-semibold text-white/90 mb-1">
                  Ghana city / town
                </label>
                <input
                  id="hq-dest"
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Accra, Kumasi"
                  className="w-full min-h-[46px] rounded-[0.75rem] border border-white/22 bg-white/12 px-3.5 text-base sm:text-sm text-white placeholder:text-white/55 focus:bg-white/20 focus:border-[#C9A24B] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-white/90 mb-1.5">Freight mode</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "sea", label: "Sea freight" },
                    { id: "air", label: "Air freight" },
                    { id: "undecided", label: "Not sure" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`min-h-[40px] rounded-[0.65rem] border text-xs font-semibold transition-colors cursor-pointer ${
                      mode === m.id
                        ? "border-[#C9A24B] bg-[#C9A24B]/24 text-white"
                        : "border-white/18 bg-white/[0.06] text-white/80 hover:bg-white/12 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="group w-full inline-flex min-h-[50px] items-center justify-between rounded-full bg-[#B3141F] pl-6 pr-2 py-2 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(179,20,31,0.75)] hover:bg-[#8E0E17] active:scale-[0.98] transition-[background-color,transform] cursor-pointer"
            >
              <span>Continue to custom quote</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/18 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <p className="text-center text-xs text-white/75">
              No account needed. Quotes are reviewed during office hours.
            </p>
          </form>
        ) : (
          <form noValidate onSubmit={handleTrack} className="mt-5 space-y-4">
            <div>
              <label htmlFor="ht-number" className="block text-xs font-semibold text-white/90 mb-1">
                HMS tracking number
              </label>
              <input
                id="ht-number"
                type="text"
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                placeholder="HMS-7K3QX9PD2"
                className="w-full min-h-[50px] rounded-[0.75rem] border border-white/22 bg-white/12 px-4 text-base font-data text-white placeholder:text-white/55 focus:bg-white/20 focus:border-[#C9A24B] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              className="group w-full inline-flex min-h-[50px] items-center justify-between rounded-full bg-[#C9A24B] pl-6 pr-2 py-2 text-sm font-semibold text-[#061538] hover:bg-[#d8b460] active:scale-[0.98] transition-[background-color,transform] cursor-pointer"
            >
              <span>Track shipment status</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#061538]/12 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <PackageSearch className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            {recent.length > 0 ? (
              <div className="pt-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-condensed text-white/70">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Recent lookups
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {recent.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => router.push(`/track/${encodeURIComponent(code)}`)}
                      className="rounded-full border border-white/25 bg-white/12 px-2.5 py-1 font-data text-[11px] text-white hover:border-[#C9A24B] cursor-pointer"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-xs text-white/75">
                Shows shipment status and dates only, with no personal details.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
