"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

const SPLASH_LAST_SEEN_KEY = "hms_splash_last_seen_v1";
const SPLASH_COOLDOWN_MS = 30 * 60 * 1000; // Replay after 30 minutes of inactivity

/**
 * Plays the cinematic 9:16 mobile splash screen on first mobile visit
 * and again after 30 minutes of inactivity (< 768px only), while skipping
 * immediate refreshes and in-app navigation. Dismissible immediately on tap.
 */
export function MobileSplashIntro() {
  const pathname = usePathname();
  const [phase, setPhase] = React.useState<"hidden" | "show" | "fade">("hidden");

  React.useEffect(() => {
    if (pathname === "/splash") return;
    if (typeof window === "undefined") return;
    if (window.innerWidth >= 768) return;

    const now = Date.now();
    try {
      const lastSeenRaw = localStorage.getItem(SPLASH_LAST_SEEN_KEY);
      const lastSeen = lastSeenRaw ? Number(lastSeenRaw) : 0;
      if (Number.isFinite(lastSeen) && lastSeen > 0 && now - lastSeen < SPLASH_COOLDOWN_MS) {
        return;
      }
      localStorage.setItem(SPLASH_LAST_SEEN_KEY, String(now));
    } catch {
      // Proceed even if localStorage is blocked
    }

    setPhase("show");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const fadeTimer = window.setTimeout(() => {
      setPhase("fade");
    }, 2400);

    const hideTimer = window.setTimeout(() => {
      setPhase("hidden");
      document.body.style.overflow = prevOverflow;
    }, 2950);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [pathname]);

  function dismissNow() {
    setPhase("fade");
    window.setTimeout(() => {
      setPhase("hidden");
      document.body.style.overflow = "";
    }, 400);
  }

  if (phase === "hidden") return null;

  return (
    <div
      onClick={dismissNow}
      role="presentation"
      aria-label="Happy Men Shipping Ltd. welcome splash screen"
      className={`md:hidden fixed inset-0 z-[100] flex items-center justify-center bg-[#020816] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === "fade" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="hms-splash-root relative flex flex-col items-center justify-between w-full max-w-[430px] min-w-[320px] h-[100dvh] px-[8%] py-[max(2rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] overflow-hidden">
        <div
          aria-hidden="true"
          className="hms-splash-vignette pointer-events-none absolute inset-0"
        />

        {/* Upper section (~45%): Globe, airplane & orbital swoosh */}
        <div className="relative z-10 flex w-full flex-[45] flex-col items-center justify-end pb-2">
          <div
            aria-hidden="true"
            className="hms-splash-glow pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[44%] h-[78%] w-[92%] rounded-full bg-[radial-gradient(circle,rgba(46,152,255,0.42)_0%,rgba(18,108,226,0.22)_46%,transparent_74%)] blur-2xl"
          />
          <div
            aria-hidden="true"
            className="hms-splash-trail pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[38%] h-[42%] w-[88%] rounded-full border-t-[3px] border-[#d21824]/55 blur-[4px] -rotate-[12deg]"
          />
          <div className="hms-splash-globe relative w-[92%] max-w-[360px]">
            <img
              src="/splash/hms-globe-mark.png"
              alt="Happy Men Shipping Ltd. globe, airplane and orbital swoosh"
              width={918}
              height={555}
              fetchPriority="high"
              className="w-full h-auto object-contain select-none"
              draggable={false}
            />
            <div
              aria-hidden="true"
              className="mx-auto -mt-2 h-4 w-[58%] rounded-full bg-[#00030e]/80 blur-md"
            />
          </div>
        </div>

        {/* Middle section (~30%): Wordmark */}
        <div className="relative z-10 flex w-full flex-[30] items-center justify-center">
          <img
            src="/splash/hms-wordmark-dark.png"
            alt="HAPPY MEN SHIPPING LTD"
            width={1162}
            height={388}
            fetchPriority="high"
            className="hms-splash-word w-[94%] max-w-[365px] h-auto object-contain select-none drop-shadow-[0_10px_28px_rgba(0,4,16,0.55)]"
            draggable={false}
          />
        </div>

        {/* Lower section (~15%): Tagline */}
        <div className="relative z-10 flex w-full flex-[15] items-center justify-center">
          <div className="hms-splash-tagline flex w-full items-center justify-center gap-3.5 px-1">
            <span
              aria-hidden="true"
              className="hms-splash-line-left h-px flex-1 max-w-[68px] bg-[#d4e0f5]/60"
            />
            <p className="font-display italic text-[17px] sm:text-[19px] tracking-[0.02em] text-[#f2f6fc] whitespace-nowrap">
              Door to Door Services
            </p>
            <span
              aria-hidden="true"
              className="hms-splash-line-right h-px flex-1 max-w-[68px] bg-[#d4e0f5]/60"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
