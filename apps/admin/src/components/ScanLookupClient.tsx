"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, FieldLabel, TextInput } from "@hms/ui";

export function ScanLookupClient() {
  const router = useRouter();
  const [code, setCode] = React.useState("");

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/shipments?q=${encodeURIComponent(cleaned)}`);
  }

  return (
    <form onSubmit={handleLookup} className="mt-6 max-w-lg rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
      <div>
        <FieldLabel htmlFor="scan-code" required>Tracking or package label code</FieldLabel>
        <TextInput
          id="scan-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="HMS-7K3QX9PD2 or HMS-7K3QX9PD2-01"
          className="font-data"
          required
        />
      </div>
      <Button type="submit" variant="primary" size="lg" className="w-full">
        Find shipment
      </Button>
    </form>
  );
}
