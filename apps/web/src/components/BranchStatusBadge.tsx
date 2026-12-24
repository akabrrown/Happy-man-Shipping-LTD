"use client";

import * as React from "react";

export function BranchStatusBadge({ timezone }: { timezone: "Europe/London" | "Africa/Accra" }) {
  const [status, setStatus] = React.useState<{ open: boolean; label: string } | null>(null);

  React.useEffect(() => {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);

      const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
      const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
      const isOpenDay = weekday !== "Sun";
      const isOpenHour = hour >= 8 && hour < 17;
      const open = isOpenDay && isOpenHour;

      setStatus({
        open,
        label: open
          ? "Open now · Closes 17:00"
          : isOpenDay && hour < 8
          ? "Closed · Opens today at 08:00"
          : "Closed · Opens Mon–Sat 08:00",
      });
    } catch {
      setStatus({ open: false, label: "Mon–Sat · 08:00–17:00" });
    }
  }, [timezone]);

  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F8] px-3 py-1 text-[11px] font-semibold text-[#56627A]">
        Mon–Sat · 08:00–17:00
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
        status.open
          ? "bg-[#1E6B3A]/12 text-[#1E6B3A]"
          : "bg-[#56627A]/12 text-[#56627A]"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${status.open ? "bg-[#1E6B3A]" : "bg-[#56627A]"}`}
        aria-hidden="true"
      />
      <span>{status.label}</span>
    </span>
  );
}
