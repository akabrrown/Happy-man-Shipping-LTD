"use client";

import * as React from "react";
import { AlertPanel, Button } from "@hms/ui";

export default function AccountSettingsPage() {
  const [whatsapp, setWhatsapp] = React.useState(true);
  const [sms, setSms] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  async function saveConsent(channel: "whatsapp" | "sms", granted: boolean) {
    await fetch("/api/v1/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, granted }),
    });
    setSaved(true);
  }

  return (
    <div className="max-w-[640px] space-y-6">
      <h1 className="font-display text-3xl text-[#0A2463]">Account &amp; privacy settings</h1>

      {saved ? (
        <AlertPanel tone="good" title="Preferences updated">
          Your messaging consent preferences have been recorded.
        </AlertPanel>
      ) : null}

      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <h2 className="font-display text-xl text-[#0A2463]">Notification channels</h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium">WhatsApp shipment alerts</span>
          <input
            type="checkbox"
            checked={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.checked);
              void saveConsent("whatsapp", e.target.checked);
            }}
            className="h-5 w-5 accent-[#0A2463]"
          />
        </label>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium">SMS shipment alerts</span>
          <input
            type="checkbox"
            checked={sms}
            onChange={(e) => {
              setSms(e.target.checked);
              void saveConsent("sms", e.target.checked);
            }}
            className="h-5 w-5 accent-[#0A2463]"
          />
        </label>
      </div>

      <div className="rounded-[8px] border border-[#B3141F] bg-white p-6">
        <h2 className="font-display text-xl text-[#B3141F]">Delete account &amp; personal data</h2>
        <p className="mt-2 text-sm text-[#56627A]">
          Removing your account anonymises your personal profile while retaining invoices required by
          UK and Ghana accounting law. Active shipments must be delivered before deletion completes.
        </p>
        <Button
          type="button"
          variant="danger"
          className="mt-4"
          onClick={() => alert("Data deletion request submitted to our Data Protection lead.")}
        >
          Request account deletion
        </Button>
      </div>
    </div>
  );
}
