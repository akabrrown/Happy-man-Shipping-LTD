"use client";

import * as React from "react";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export default function AdminNewIntakePage() {
  const [trackingNo, setTrackingNo] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState("clothing_personal");
  const [weightKg, setWeightKg] = React.useState("");
  const [lengthCm, setLengthCm] = React.useState("");
  const [widthCm, setWidthCm] = React.useState("");
  const [heightCm, setHeightCm] = React.useState("");
  const [shelfLocation, setShelfLocation] = React.useState("");
  const [condition, setCondition] = React.useState<"ok" | "damaged">("ok");
  const [createdLabel, setCreatedLabel] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setCreatedLabel(null);
    const res = await fetch("/api/v1/admin/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trackingNo,
        description,
        category,
        weightKg: weightKg ? Number(weightKg) : undefined,
        lengthCm: lengthCm ? Number(lengthCm) : undefined,
        widthCm: widthCm ? Number(widthCm) : undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        shelfLocation: shelfLocation || undefined,
        condition,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error?.message ?? "Intake failed");
      return;
    }
    setCreatedLabel(data.label_code);
  }

  return (
    <div className="mx-auto max-w-[680px] p-6">
      <h1 className="font-display text-3xl text-[#0A2463]">UK Warehouse Intake</h1>
      <p className="mt-1 text-sm text-[#56627A]">
        Record arriving package, condition, shelf/bay, and optional weight/dimensions.
      </p>

      {createdLabel ? (
        <div className="mt-4">
          <AlertPanel tone="good" title="Package received">
            Barcode label code: <span className="font-data font-semibold">{createdLabel}</span>
          </AlertPanel>
        </div>
      ) : null}
      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Intake error">{error}</AlertPanel>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <div>
          <FieldLabel htmlFor="trackingNo" required>Tracking number</FieldLabel>
          <TextInput id="trackingNo" value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} placeholder="HMS-7K3QX9PD2" className="font-data" required />
        </div>
        <div>
          <FieldLabel htmlFor="description" required>Item description</FieldLabel>
          <TextInput id="description" value={description} onChange={(e) => setDescription(e.target.value)} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="category" required>Cargo category</FieldLabel>
            <SelectInput id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="clothing_personal">Clothing &amp; personal effects</option>
              <option value="household">Household goods &amp; furniture</option>
              <option value="electronics">Electronics &amp; appliances</option>
              <option value="food_non_perishable">Non-perishable food</option>
              <option value="commercial">Commercial &amp; wholesale</option>
              <option value="documents">Documents &amp; small parcels</option>
              <option value="machinery_tools">Machinery &amp; tools</option>
              <option value="vehicle_parts">Vehicles &amp; auto parts</option>
              <option value="fragile_high_value">Fragile / high-value</option>
              <option value="oversized">Oversized / heavy</option>
            </SelectInput>
          </div>
          <div>
            <FieldLabel htmlFor="condition" required>Arrival condition</FieldLabel>
            <SelectInput id="condition" value={condition} onChange={(e) => setCondition(e.target.value as "ok" | "damaged")}>
              <option value="ok">OK</option>
              <option value="damaged">Damaged on arrival</option>
            </SelectInput>
          </div>
        </div>
        <div className="grid gap-3 grid-cols-4">
          <div>
            <FieldLabel htmlFor="weight">Weight (kg)</FieldLabel>
            <TextInput id="weight" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="len">L (cm)</FieldLabel>
            <TextInput id="len" type="number" value={lengthCm} onChange={(e) => setLengthCm(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="wid">W (cm)</FieldLabel>
            <TextInput id="wid" type="number" value={widthCm} onChange={(e) => setWidthCm(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="hei">H (cm)</FieldLabel>
            <TextInput id="hei" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="shelf">Warehouse shelf / bay</FieldLabel>
          <TextInput id="shelf" value={shelfLocation} onChange={(e) => setShelfLocation(e.target.value)} placeholder="e.g. Bay A-04" />
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={saving}>
          Confirm intake &amp; generate label
        </Button>
      </form>
    </div>
  );
}
