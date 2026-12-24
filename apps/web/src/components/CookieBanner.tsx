"use client";

import * as React from "react";
import Link from "next/link";

const COOKIE_KEY = "hms_cookie_consent";

export function CookieBanner() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  function saveChoice(choice: "accepted" | "rejected") {
    try {
      localStorage.setItem(COOKIE_KEY, choice);
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed bottom-24 md:bottom-4 left-4 right-4 md:left-6 md:max-w-lg z-40 rounded-[1rem] border border-[#0A2463]/12 bg-white/95 backdrop-blur-xl p-4 shadow-lg"
    >
      <p className="font-semibold text-sm text-[#0A2463]">Cookies and privacy</p>
      <p className="mt-1 text-xs text-[#56627A]">
        We use essential cookies for site security and optional analytics to improve our service.{" "}
        <Link href="/cookies" className="underline text-[#0A2463]">
          Read our Cookie Notice
        </Link>
        .
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => saveChoice("rejected")}
          className="min-h-[40px] rounded-[6px] border border-[#0A2463] bg-white px-3 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8] cursor-pointer"
        >
          Reject non-essential
        </button>
        <button
          type="button"
          onClick={() => saveChoice("accepted")}
          className="min-h-[40px] rounded-[6px] border border-[#0A2463] bg-[#0A2463] px-3 text-sm font-semibold text-white hover:bg-[#061538] cursor-pointer"
        >
          Accept analytics
        </button>
      </div>
    </div>
  );
}
