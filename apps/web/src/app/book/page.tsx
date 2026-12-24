"use client";

import * as React from "react";
import Link from "next/link";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput, TextareaInput } from "@hms/ui";

interface InventoryRow {
  description: string;
  quantity: string;
  unitValueGbp: string;
  condition: "new" | "used";
}

export default function BookPage() {
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);
  const [senderName, setSenderName] = React.useState("");
  const [senderPhone, setSenderPhone] = React.useState("");
  const [senderEmail, setSenderEmail] = React.useState("");
  const [pickupLine1, setPickupLine1] = React.useState("");
  const [pickupCity, setPickupCity] = React.useState("");
  const [pickupPostcode, setPickupPostcode] = React.useState("");

  const [recipientName, setRecipientName] = React.useState("");
  const [recipientPhone, setRecipientPhone] = React.useState("");
  const [recipientAddressLine, setRecipientAddressLine] = React.useState("");
  const [recipientCity, setRecipientCity] = React.useState("");
  const [recipientLandmark, setRecipientLandmark] = React.useState("");
  const [recipientDigitalAddress, setRecipientDigitalAddress] = React.useState("");

  const [freightMode, setFreightMode] = React.useState<"sea" | "air" | "undecided">("sea");
  const [packageDescription, setPackageDescription] = React.useState("");
  const [packageCategory, setPackageCategory] = React.useState("clothing_personal");
  const [inventory, setInventory] = React.useState<InventoryRow[]>([
    { description: "", quantity: "1", unitValueGbp: "", condition: "used" },
  ]);

  const [collectionMethod, setCollectionMethod] = React.useState<"dropoff" | "pickup">("dropoff");
  const [deliveryMethod, setDeliveryMethod] = React.useState<"home_delivery" | "branch_pickup">("home_delivery");
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    bookingRef: string;
    trackingNo: string;
    guestLink: string;
  } | null>(null);

  function addInventoryRow() {
    setInventory((prev) => [
      ...prev,
      { description: "", quantity: "1", unitValueGbp: "", condition: "used" },
    ]);
  }

  function updateInventoryRow(idx: number, patch: Partial<InventoryRow>) {
    setInventory((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderPhone,
          senderEmail: senderEmail || undefined,
          pickupAddress:
            collectionMethod === "pickup"
              ? { line1: pickupLine1, city: pickupCity, postcode: pickupPostcode }
              : undefined,
          recipientName,
          recipientPhone,
          recipientAddressLine,
          recipientCity,
          recipientLandmark: recipientLandmark || undefined,
          recipientDigitalAddress: recipientDigitalAddress || undefined,
          collectionMethod,
          deliveryMethod,
          freightMode,
          packageDescription,
          packageCategory,
          inventoryItems: inventory
            .filter((r) => r.description.trim().length >= 2)
            .map((r) => ({
              description: r.description,
              quantity: Number(r.quantity) || 1,
              unitValueMinor: r.unitValueGbp ? Math.round(Number(r.unitValueGbp) * 100) : undefined,
              currency: "GBP",
              condition: r.condition,
            })),
          termsAccepted,
          whatsappOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "Booking could not be submitted.");
        setSubmitting(false);
        return;
      }
      setResult(data);
    } catch {
      setErrorMsg("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-[700px] px-4 py-12">
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-8">
          <p className="font-condensed text-xs text-[#1E6B3A]">BOOKING SUBMITTED</p>
          <h1 className="mt-1 font-display text-3xl text-[#0A2463]">
            Your tracking number is{" "}
            <span className="font-data">{result.trackingNo}</span>
          </h1>
          <p className="mt-3 text-sm text-[#0E1A33]">
            Booking reference <span className="font-data">{result.bookingRef}</span>. Our team
            reviews incoming bookings before collection or drop-off.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={result.guestLink}
              className="rounded-[6px] bg-[#0A2463] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Open booking details
            </Link>
            <Link
              href="/register"
              className="rounded-[6px] border border-[#D8DCE6] px-5 py-2.5 text-sm font-semibold text-[#0A2463]"
            >
              Save this booking to an account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">ONLINE BOOKING · STEP {step} OF 4</p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl text-[#0A2463]">Book a shipment</h1>

      <div className="mt-5 grid grid-cols-4 gap-2">
        {["1. Sender", "2. Recipient", "3. Items & Inventory", "4. Collection"].map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep((i + 1) as 1 | 2 | 3 | 4)}
            className={`rounded-[6px] border px-2.5 py-2 text-left text-xs font-semibold cursor-pointer ${
              step === i + 1
                ? "border-[#0A2463] bg-[#0A2463] text-white"
                : "border-[#D8DCE6] bg-white text-[#56627A]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <div className="mt-5">
          <AlertPanel tone="problem" title="Booking error">
            {errorMsg}
          </AlertPanel>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-5">
        {step === 1 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="senderName" required>Sender full name</FieldLabel>
                <TextInput id="senderName" value={senderName} onChange={(e) => setSenderName(e.target.value)} required />
              </div>
              <div>
                <FieldLabel htmlFor="senderPhone" required>Sender phone / WhatsApp</FieldLabel>
                <TextInput id="senderPhone" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="+44 7..." required />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="senderEmail">Email (optional)</FieldLabel>
              <TextInput id="senderEmail" type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setStep(2)}>Next: Recipient →</Button>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="recipientName" required>Ghana recipient name</FieldLabel>
                <TextInput id="recipientName" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />
              </div>
              <div>
                <FieldLabel htmlFor="recipientPhone" required>Ghana phone / WhatsApp</FieldLabel>
                <TextInput id="recipientPhone" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} placeholder="+233..." required />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="recipientAddressLine" required>Delivery address</FieldLabel>
              <TextInput id="recipientAddressLine" value={recipientAddressLine} onChange={(e) => setRecipientAddressLine(e.target.value)} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="recipientCity" required>City / Town</FieldLabel>
                <TextInput id="recipientCity" value={recipientCity} onChange={(e) => setRecipientCity(e.target.value)} required />
              </div>
              <div>
                <FieldLabel htmlFor="recipientLandmark">Nearest landmark</FieldLabel>
                <TextInput id="recipientLandmark" value={recipientLandmark} onChange={(e) => setRecipientLandmark(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="recipientDigitalAddress">GhanaPost GPS</FieldLabel>
                <TextInput id="recipientDigitalAddress" value={recipientDigitalAddress} onChange={(e) => setRecipientDigitalAddress(e.target.value)} placeholder="e.g. GA-183-8164" />
              </div>
            </div>
            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>← Back</Button>
              <Button type="button" variant="secondary" onClick={() => setStep(3)}>Next: Items &amp; Inventory →</Button>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="freightMode" required>Freight mode</FieldLabel>
                <SelectInput id="freightMode" value={freightMode} onChange={(e) => setFreightMode(e.target.value as "sea" | "air" | "undecided")}>
                  <option value="sea">Sea freight</option>
                  <option value="air">Air freight</option>
                  <option value="undecided">Undecided</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="packageCategory" required>Cargo category</FieldLabel>
                <SelectInput id="packageCategory" value={packageCategory} onChange={(e) => setPackageCategory(e.target.value)}>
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
            </div>
            <div>
              <FieldLabel htmlFor="packageDescription" required>Package summary</FieldLabel>
              <TextareaInput id="packageDescription" rows={2} value={packageDescription} onChange={(e) => setPackageDescription(e.target.value)} required />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#0A2463]">Shipper&apos;s Inventory (English)</p>
                <button type="button" onClick={addInventoryRow} className="text-xs font-semibold text-[#0A2463] underline cursor-pointer">
                  + Add item
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {inventory.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      placeholder="Item description"
                      value={row.description}
                      onChange={(e) => updateInventoryRow(idx, { description: e.target.value })}
                      className="col-span-6 rounded-[6px] border border-[#D8DCE6] px-2.5 py-2 text-sm"
                      required
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      value={row.quantity}
                      onChange={(e) => updateInventoryRow(idx, { quantity: e.target.value })}
                      className="col-span-2 rounded-[6px] border border-[#D8DCE6] px-2.5 py-2 text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="£ Value"
                      value={row.unitValueGbp}
                      onChange={(e) => updateInventoryRow(idx, { unitValueGbp: e.target.value })}
                      className="col-span-2 rounded-[6px] border border-[#D8DCE6] px-2.5 py-2 text-sm"
                    />
                    <select
                      value={row.condition}
                      onChange={(e) => updateInventoryRow(idx, { condition: e.target.value as "new" | "used" })}
                      className="col-span-2 rounded-[6px] border border-[#D8DCE6] px-2 py-2 text-sm"
                    >
                      <option value="used">Used</option>
                      <option value="new">New</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>← Back</Button>
              <Button type="button" variant="secondary" onClick={() => setStep(4)}>Next: Collection →</Button>
            </div>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="collectionMethod" required>UK handover method</FieldLabel>
                <SelectInput id="collectionMethod" value={collectionMethod} onChange={(e) => setCollectionMethod(e.target.value as "dropoff" | "pickup")}>
                  <option value="dropoff">Drop-off at Freeman&apos;s Yard, LU7 9HL</option>
                  <option value="pickup">UK home / office collection</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="deliveryMethod" required>Ghana delivery method</FieldLabel>
                <SelectInput id="deliveryMethod" value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value as "home_delivery" | "branch_pickup")}>
                  <option value="home_delivery">Door-to-door home delivery</option>
                  <option value="branch_pickup">Nsawam Adoagyiri branch pick-up</option>
                </SelectInput>
              </div>
            </div>

            {collectionMethod === "pickup" ? (
              <div className="grid gap-4 sm:grid-cols-3 rounded-[6px] bg-[#EEF2F8] p-4 border border-[#D8DCE6]">
                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="pickupLine1" required>UK pickup street address</FieldLabel>
                  <TextInput id="pickupLine1" value={pickupLine1} onChange={(e) => setPickupLine1(e.target.value)} required />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="pickupCity" required>Town / City</FieldLabel>
                  <TextInput id="pickupCity" value={pickupCity} onChange={(e) => setPickupCity(e.target.value)} required />
                </div>
                <div>
                  <FieldLabel htmlFor="pickupPostcode" required>Postcode</FieldLabel>
                  <TextInput id="pickupPostcode" value={pickupPostcode} onChange={(e) => setPickupPostcode(e.target.value)} required />
                </div>
              </div>
            ) : null}

            <div className="space-y-2.5 border-t border-[#D8DCE6] pt-4 text-sm">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-1 h-4 w-4" required />
                <span>
                  I accept the{" "}
                  <Link href="/terms" target="_blank" className="underline font-semibold text-[#0A2463]">Shipping Terms &amp; Conditions</Link>.
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={whatsappOptIn} onChange={(e) => setWhatsappOptIn(e.target.checked)} className="mt-1 h-4 w-4" />
                <span className="text-[#56627A]">Send me booking and tracking updates on WhatsApp (optional).</span>
              </label>
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(3)}>← Back</Button>
              <Button type="submit" variant="primary" loading={submitting}>Confirm booking</Button>
            </div>
          </>
        ) : null}
      </form>
    </div>
  );
}
