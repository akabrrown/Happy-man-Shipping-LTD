import type { Metadata, Viewport } from "next";
import "./splash.css";

export const metadata: Metadata = {
  title: "Happy Men Shipping Ltd.",
  description: "Door to Door Services",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#040E27",
};

/**
 * Mobile portrait (9:16) splash screen preserving the exact original
 * Happy Men Shipping Ltd. logo assets and brand identity.
 */
export default function MobileSplashPage() {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020816] overflow-hidden"
      aria-label="Happy Men Shipping Ltd. splash screen"
    >
      <div className="hms-splash-root relative flex flex-col items-center justify-between w-full max-w-[430px] min-w-[320px] h-[100dvh] max-h-[960px] px-[8%] py-[max(2rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] overflow-hidden">
        {/* Corner vignette depth */}
        <div
          aria-hidden="true"
          className="hms-splash-vignette pointer-events-none absolute inset-0"
        />

        {/* Upper section (~45%): Globe, airplane, orbital swoosh & subtle atmospheric glow */}
        <div className="relative z-10 flex w-full flex-[45] flex-col items-center justify-end pb-2">
          {/* Atmospheric corporate blue radial illumination */}
          <div
            aria-hidden="true"
            className="hms-splash-glow pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[44%] h-[78%] w-[92%] rounded-full bg-[radial-gradient(circle,rgba(46,152,255,0.42)_0%,rgba(18,108,226,0.22)_46%,transparent_74%)] blur-2xl"
          />

          {/* Controlled red orbital light trail */}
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
            {/* Soft grounded shadow beneath the globe */}
            <div
              aria-hidden="true"
              className="mx-auto -mt-2 h-4 w-[58%] rounded-full bg-[#00030e]/80 blur-md"
            />
          </div>
        </div>

        {/* Middle section (~30%): Exact HAPPY MEN / SHIPPING LTD wordmark */}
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

        {/* Lower section (~15%): Exact tagline with subtle flanking lines */}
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
