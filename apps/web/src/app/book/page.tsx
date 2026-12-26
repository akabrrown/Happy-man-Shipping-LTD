"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CreateBookingSchema } from "@hms/types";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput, TextareaInput } from "@hms/ui";

interface InventoryRow {
  description: string;
  quantity: string;
  unitValueGbp: string;
  condition: "new" | "used";
}

interface SavedRecipientOption {
  id: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  region: string | null;
  landmark: string | null;
  digital_address: string | null;
}

interface SavedAddressOption {
  id: string;
  label: string | null;
  line1: string;
  city: string;
  postcode: string | null;
  country: string;
}

function BookPageInner() {
  const searchParams = useSearchParams();
  const quoteIdParam = searchParams.get("quoteId") ?? undefined;
  const recipientIdParam = searchParams.get("recipientId") ?? "";

  const [isSignedIn, setIsSignedIn] = React.useState(false);
  const [savedRecipients, setSavedRecipients] = React.useState<SavedRecipientOption[]>([]);
  const [savedAddresses, setSavedAddresses] = React.useState<SavedAddressOption[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = React.useState<string>("");
  const [linkedQuoteRef, setLinkedQuoteRef] = React.useState<string | null>(null);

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
  const [recipientRegion, setRecipientRegion] = React.useState("");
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
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string | undefined>>({});
  const [result, setResult] = React.useState<{
    bookingRef: string;
    shipmentId?: string;
    trackingNo: string;
    guestLink: string;
  } | null>(null);

  const applySavedRecipient = React.useCallback((rec: SavedRecipientOption) => {
    setSelectedRecipientId(rec.id);
    setRecipientName(rec.full_name);
    setRecipientPhone(rec.phone);
    setRecipientAddressLine(rec.address_line);
    setRecipientCity(rec.city);
    setRecipientRegion(rec.region ?? "");
    setRecipientLandmark(rec.landmark ?? "");
    setRecipientDigitalAddress(rec.digital_address ?? "");
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function prefillFromPortal() {
      try {
        const [profRes, recRes] = await Promise.all([
          fetch("/api/v1/account/profile"),
          fetch("/api/v1/account/recipients"),
        ]);
        if (cancelled) return;

        if (profRes.ok) {
          const prof = await profRes.json();
          setIsSignedIn(true);
          if (prof.customer) {
            setSenderName((prev) => prev || prof.customer.fullName || "");
            setSenderPhone((prev) => prev || prof.customer.phone || "");
            setSenderEmail((prev) => prev || prof.customer.email || "");
          }
          const ukAddresses = ((prof.addresses ?? []) as SavedAddressOption[]).filter(
            (a) => a.country === "GB"
          );
          setSavedAddresses(ukAddresses);
          if (ukAddresses[0]) {
            setPickupLine1((prev) => prev || ukAddresses[0]!.line1);
            setPickupCity((prev) => prev || ukAddresses[0]!.city);
            setPickupPostcode((prev) => prev || (ukAddresses[0]!.postcode ?? ""));
          }
        }

        if (recRes.ok) {
          const recData = await recRes.json();
          const list = (recData.recipients ?? []) as SavedRecipientOption[];
          setSavedRecipients(list);
          if (recipientIdParam) {
            const matched = list.find((r) => r.id === recipientIdParam);
            if (matched) applySavedRecipient(matched);
          }
        }

        if (quoteIdParam) {
          const qRes = await fetch(`/api/v1/quotes/${encodeURIComponent(quoteIdParam)}`);
          if (!cancelled && qRes.ok) {
            const q = await qRes.json();
            setLinkedQuoteRef(q.ref ?? null);
            if (q.contact_name) setSenderName((prev) => prev || q.contact_name);
            if (q.contact_phone) setSenderPhone((prev) => prev || q.contact_phone);
            if (q.contact_email) setSenderEmail((prev) => prev || q.contact_email);
            if (q.destination_city) setRecipientCity((prev) => prev || q.destination_city);
            if (q.destination_region) setRecipientRegion((prev) => prev || q.destination_region);
            if (q.freight_mode === "air" || q.freight_mode === "sea" || q.freight_mode === "undecided") {
              setFreightMode(q.freight_mode);
            }
            if (q.item_description) {
              setPackageDescription((prev) => prev || q.item_description);
            }
          }
        }
      } catch {
        // Silent fallback for anonymous guest booking
      }
    }
    void prefillFromPortal();
    return () => {
      cancelled = true;
    };
  }, [applySavedRecipient, quoteIdParam, recipientIdParam]);

  function addInventoryRow() {
    setInventory((prev) => [
      ...prev,
      { description: "", quantity: "1", unitValueGbp: "", condition: "used" },
    ]);
  }

  function updateInventoryRow(idx: number, patch: Partial<InventoryRow>) {
    setInventory((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  function validateBooking(): string | null {
    if (senderName.trim().length < 2) return "Enter the sender full name (at least 2 characters).";
    if (!/^\+?[0-9\s().-]{7,20}$/.test(senderPhone.trim())) return "Enter a valid sender phone number.";
    if (senderEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) return "Enter a valid sender email address.";
    if (collectionMethod === "pickup") {
      if (pickupLine1.trim().length < 4) return "Enter a pickup address line.";
      if (pickupCity.trim().length < 2) return "Enter the pickup city.";
      if (pickupPostcode.trim().length < 3) return "Enter a valid pickup postcode.";
    }
    if (recipientName.trim().length < 2) return "Enter the recipient full name.";
    if (!/^\+?[0-9\s().-]{7,20}$/.test(recipientPhone.trim())) return "Enter a valid recipient phone number.";
    if (recipientAddressLine.trim().length < 4) return "Enter the recipient delivery address.";
    if (recipientCity.trim().length < 2) return "Enter the recipient city/town.";
    if (packageDescription.trim().length < 5) return "Describe the package contents (at least 5 characters).";
    if (!termsAccepted) return "You must accept the terms before submitting the booking.";
    const validItems = inventory.filter((r) => r.description.trim().length >= 2);
    if (validItems.length === 0) return "Add at least one inventory item description.";
    for (const item of validItems) {
      if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 9999) return "Inventory quantity must be between 1 and 9999.";
      if (item.unitValueGbp && (!Number.isFinite(Number(item.unitValueGbp)) || Number(item.unitValueGbp) < 0)) return "Item value must be a valid number.";
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const payload = {
      quoteId: quoteIdParam,
      recipientId: selectedRecipientId || undefined,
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
      recipientRegion: recipientRegion || undefined,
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
          currency: "GBP" as const,
          condition: r.condition,
        })),
      termsAccepted,
      whatsappOptIn,
    };

    const parsed = CreateBookingSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      const next: Record<string, string | undefined> = {};
      for (const [k, v] of Object.entries(flat)) next[k] = v?.[0];
      setFieldErrors(next);
      if (next.senderName || next.senderPhone || next.senderEmail) setStep(1);
      else if (next.recipientName || next.recipientPhone || next.recipientAddressLine || next.recipientCity) setStep(2);
      else if (next.packageDescription || next.inventoryItems) setStep(3);
      else setStep(4);
      setErrorMsg("Please check the highlighted booking fields.");
      return;
    }

    const validationError = validateBooking();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error?.fields) {
          const next: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(data.error.fields as Record<string, string[]>)) {
            next[k] = v?.[0];
          }
          setFieldErrors(next);
        }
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
        <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-8">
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
            {isSignedIn && result.shipmentId ? (
              <Link
                href={`/account/shipments/${result.shipmentId}`}
                className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#0A2463] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#061538]"
              >
                View in your customer portal
              </Link>
            ) : (
              <>
                <Link
                  href={result.guestLink}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[#0A2463] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Open booking details
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[#D8DCE6] px-5 py-2.5 text-sm font-semibold text-[#0A2463]"
                >
                  Save this booking to an account
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">
        ONLINE BOOKING Â· STEP {step} OF 4
        {linkedQuoteRef ? ` Â· QUOTE ${linkedQuoteRef}` : ""}
      </p>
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

      <form noValidate onSubmit={handleSubmit} className="mt-6 rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-5">
        {step === 1 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="senderName" required>Sender full name</FieldLabel>
                <TextInput
                  id="senderName"
                  value={senderName}
                  error={fieldErrors.senderName}
                  onChange={(e) => {
                    setSenderName(e.target.value);
                    if (fieldErrors.senderName) setFieldErrors((p) => ({ ...p, senderName: undefined }));
                  }}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="senderPhone" required>Sender phone / WhatsApp</FieldLabel>
                <TextInput
                  id="senderPhone"
                  value={senderPhone}
                  error={fieldErrors.senderPhone}
                  onChange={(e) => {
                    setSenderPhone(e.target.value);
                    if (fieldErrors.senderPhone) setFieldErrors((p) => ({ ...p, senderPhone: undefined }));
                  }}
                  placeholder="+44 7..."
                  required
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="senderEmail">Email (optional)</FieldLabel>
              <TextInput
                id="senderEmail"
                type="email"
                value={senderEmail}
                error={fieldErrors.senderEmail}
                onChange={(e) => {
                  setSenderEmail(e.target.value);
                  if (fieldErrors.senderEmail) setFieldErrors((p) => ({ ...p, senderEmail: undefined }));
                }}
              />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setStep(2)}>Next: Recipient →</Button>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            {savedRecipients.length > 0 ? (
              <div className="rounded-[8px] border border-[#D8DCE6] bg-[#FAF7F0] p-3.5">
                <FieldLabel htmlFor="saved-recipient-picker">
                  Choose a saved Ghana recipient
                </FieldLabel>
                <SelectInput
                  id="saved-recipient-picker"
                  value={selectedRecipientId}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      setSelectedRecipientId("");
                      return;
                    }
                    const found = savedRecipients.find((r) => r.id === val);
                    if (found) applySavedRecipient(found);
                  }}
                >
                  <option value="">Enter a new recipient manually</option>
                  {savedRecipients.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.full_name} — {r.city} ({r.phone})
                    </option>
                  ))}
                </SelectInput>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="recipientName" required>Ghana recipient name</FieldLabel>
                <TextInput
                  id="recipientName"
                  value={recipientName}
                  onChange={(e) => {
                    setSelectedRecipientId("");
                    setRecipientName(e.target.value);
                  }}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="recipientPhone" required>Ghana phone / WhatsApp</FieldLabel>
                <TextInput
                  id="recipientPhone"
                  value={recipientPhone}
                  onChange={(e) => {
                    setSelectedRecipientId("");
                    setRecipientPhone(e.target.value);
                  }}
                  placeholder="+233..."
                  required
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="recipientAddressLine" required>Delivery address</FieldLabel>
              <TextInput
                id="recipientAddressLine"
                value={recipientAddressLine}
                onChange={(e) => {
                  setSelectedRecipientId("");
                  setRecipientAddressLine(e.target.value);
                }}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="recipientCity" required>City / Town</FieldLabel>
                <TextInput
                  id="recipientCity"
                  value={recipientCity}
                  onChange={(e) => {
                    setSelectedRecipientId("");
                    setRecipientCity(e.target.value);
                  }}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="recipientLandmark">Nearest landmark</FieldLabel>
                <TextInput
                  id="recipientLandmark"
                  value={recipientLandmark}
                  onChange={(e) => {
                    setSelectedRecipientId("");
                    setRecipientLandmark(e.target.value);
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="recipientDigitalAddress">GhanaPost GPS</FieldLabel>
                <TextInput
                  id="recipientDigitalAddress"
                  value={recipientDigitalAddress}
                  onChange={(e) => {
                    setSelectedRecipientId("");
                    setRecipientDigitalAddress(e.target.value);
                  }}
                  placeholder="e.g. GA-183-8164"
                />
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
              <div className="space-y-3 rounded-[8px] bg-[#EEF2F8] p-4 border border-[#D8DCE6]">
                {savedAddresses.length > 0 ? (
                  <div>
                    <FieldLabel htmlFor="saved-uk-addr">Use saved UK pickup address</FieldLabel>
                    <SelectInput
                      id="saved-uk-addr"
                      defaultValue={savedAddresses[0]?.id ?? ""}
                      onChange={(e) => {
                        const found = savedAddresses.find((a) => a.id === e.target.value);
                        if (found) {
                          setPickupLine1(found.line1);
                          setPickupCity(found.city);
                          setPickupPostcode(found.postcode ?? "");
                        }
                      }}
                    >
                      {savedAddresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label ?? "UK Address"} — {a.line1}, {a.city} {a.postcode ?? ""}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-3">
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

export default function BookPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[760px] px-4 py-12 space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
          <div className="h-80 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
        </div>
      }
    >
      <BookPageInner />
    </React.Suspense>
  );
}

