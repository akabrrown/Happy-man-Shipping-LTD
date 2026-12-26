"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput, TextareaInput } from "@hms/ui";

const DRAFT_KEY = "hms_quote_draft_v1";

interface QuoteDraft {
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  freightMode: "air" | "sea" | "undecided";
  itemDescription: string;
  quantity: string;
  estWeightKg: string;
  estDimensions: string;
  originCity: string;
  destinationCity: string;
  destinationRegion: string;
  notes: string;
}

const EMPTY_DRAFT: QuoteDraft = {
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  freightMode: "sea",
  itemDescription: "",
  quantity: "",
  estWeightKg: "",
  estDimensions: "",
  originCity: "",
  destinationCity: "",
  destinationRegion: "",
  notes: "",
};

export default function QuotePage() {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [draft, setDraft] = React.useState<QuoteDraft>(EMPTY_DRAFT);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);
  const [smsOptIn, setSmsOptIn] = React.useState(false);
  const [honeypot, setHoneypot] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [photoFiles, setPhotoFiles] = React.useState<Array<{ name: string; size: number }>>([]);
  const [photoError, setPhotoError] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedAt: number; data: QuoteDraft };
        if (Date.now() - parsed.savedAt < 24 * 60 * 60 * 1000) {
          setDraft(parsed.data);
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    } catch {
      // ignore storage errors
    }

    // Apply pre-filled route params from Hero Dual Widget if present
    const sp = new URLSearchParams(window.location.search);
    const origin = sp.get("origin");
    const dest = sp.get("dest");
    const mode = sp.get("mode");
    if (origin || dest || mode) {
      setDraft((prev) => ({
        ...prev,
        originCity: origin || prev.originCity,
        destinationCity: dest || prev.destinationCity,
        freightMode:
          mode === "air" || mode === "sea" || mode === "undecided"
            ? mode
            : prev.freightMode,
      }));
    }

    // Pre-fill contact details if signed in to customer portal
    let cancelled = false;
    fetch("/api/v1/account/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.customer) return;
        setDraft((prev) => ({
          ...prev,
          contactName: prev.contactName || data.customer.fullName || "",
          contactPhone: prev.contactPhone || data.customer.phone || "",
          contactEmail: prev.contactEmail || data.customer.email || "",
        }));
      })
      .catch(() => {
        // Silent fallback for anonymous visitors
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function updateField<K extends keyof QuoteDraft>(key: K, value: QuoteDraft[K]) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), data: next }));
      } catch {
        // ignore
      }
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateStep(targetStep: 1 | 2 | 3): Record<string, string[]> {
    const errors: Record<string, string[]> = {};
    const phone = draft.contactPhone.trim();
    const email = draft.contactEmail.trim();

    if (targetStep === 1) {
      if (draft.contactName.trim().length < 2) errors.contactName = ["Full name must be at least 2 characters."];
      if (!/^\+?[0-9\s().-]{7,20}$/.test(phone)) errors.contactPhone = ["Enter a valid UK or Ghana phone/WhatsApp number."];
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.contactEmail = ["Enter a valid email address."];
    }

    if (targetStep === 2) {
      if (draft.itemDescription.trim().length < 10) errors.itemDescription = ["Please describe the items (at least 10 characters)."];
      if (draft.quantity && (!Number.isFinite(Number(draft.quantity)) || Number(draft.quantity) < 1 || Number(draft.quantity) > 9999)) {
        errors.quantity = ["Quantity must be between 1 and 9999."];
      }
      if (draft.estWeightKg && (!Number.isFinite(Number(draft.estWeightKg)) || Number(draft.estWeightKg) <= 0 || Number(draft.estWeightKg) > 100000)) {
        errors.estWeightKg = ["Weight must be a positive number."];
      }
    }

    if (targetStep === 3) {
      if (draft.originCity.trim().length < 2) errors.originCity = ["Enter the UK origin town or postcode."];
      if (draft.destinationCity.trim().length < 2) errors.destinationCity = ["Enter the Ghana destination city or town."];
      if (!termsAccepted) errors.termsAccepted = ["You must accept the terms and prohibited items policy."];
    }

    return errors;
  }

  function goToStep(nextStep: 1 | 2 | 3) {
    const current = step;
    const errors = validateStep(current);
    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setErrorMsg("Please fix the highlighted fields before continuing.");
      return;
    }
    setErrorMsg(null);
    setFieldErrors({});
    setStep(nextStep);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: draft.contactName,
          contactPhone: draft.contactPhone,
          contactEmail: draft.contactEmail || undefined,
          freightMode: draft.freightMode,
          itemDescription: draft.itemDescription,
          quantity: draft.quantity ? Number(draft.quantity) : undefined,
          estWeightKg: draft.estWeightKg ? Number(draft.estWeightKg) : undefined,
          estDimensions: draft.estDimensions || undefined,
          originCity: draft.originCity,
          destinationCity: draft.destinationCity,
          destinationRegion: draft.destinationRegion || undefined,
          notes: draft.notes || undefined,
          termsAccepted,
          whatsappOptIn,
          smsOptIn,
          honeypot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "Could not submit your quote request.");
        setFieldErrors(data.error?.fields ?? {});
        setSubmitting(false);
        return;
      }

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      router.push(`/quote/thanks?ref=${encodeURIComponent(data.ref)}`);
    } catch {
      setErrorMsg("Network error. Please try again or message us on WhatsApp.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[680px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">GET A QUOTE Â· STEP {step} OF 3</p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl text-[#0A2463]">
        Request a UK-to-Ghana shipping quote
      </h1>
      <p className="mt-2 text-sm text-[#56627A]">
        We review every request manually and reply within 4 working hours (Monâ€“Sat 8amâ€“5pm).
      </p>

      {/* Progress indicator */}
      <div className="mt-6 grid grid-cols-3 gap-2" aria-label="Quote form steps">
        {[
          { num: 1, label: "1. You" },
          { num: 2, label: "2. Your items" },
          { num: 3, label: "3. Delivery" },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as 1 | 2 | 3)}
            className={`rounded-[6px] border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
              step === s.num
                ? "border-[#0A2463] bg-[#0A2463] text-white"
                : "border-[#D8DCE6] bg-white text-[#56627A]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <div className="mt-6">
          <AlertPanel tone="problem" title="Please check your details">
            {errorMsg}
          </AlertPanel>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-5"
      >
        {/* Honeypot anti-bot field */}
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {step === 1 ? (
          <>
            <div>
              <FieldLabel htmlFor="contactName" required>
                Full name
              </FieldLabel>
              <TextInput
                id="contactName"
                value={draft.contactName}
                onChange={(e) => updateField("contactName", e.target.value)}
                placeholder="e.g. Kwame Mensah"`r`n                maxLength={100}
                error={fieldErrors.contactName?.[0]}
                required
              />
            </div>

            <div>
              <FieldLabel
                htmlFor="contactPhone"
                required
                hint="UK (+44 / 07...) or Ghana (+233 / 0...) phone or WhatsApp number"
              >
                Phone / WhatsApp number
              </FieldLabel>
              <TextInput
                id="contactPhone"
                type="tel"
                value={draft.contactPhone}
                onChange={(e) => updateField("contactPhone", e.target.value)}
                placeholder="e.g. +44 7414 463551"`r`n                maxLength={20}
                error={fieldErrors.contactPhone?.[0]}
                required
              />
            </div>

            <div>
              <FieldLabel htmlFor="contactEmail" hint="Optional, for email confirmation and PDF quotes">
                Email address
              </FieldLabel>
              <TextInput
                id="contactEmail"
                type="email"
                value={draft.contactEmail}
                onChange={(e) => updateField("contactEmail", e.target.value)}
                placeholder="you@example.com"`r`n                maxLength={254}
                error={fieldErrors.contactEmail?.[0]}
              />
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => goToStep(2)}>
                Next: Your items â†’
              </Button>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div>
              <FieldLabel htmlFor="freightMode" required>
                Preferred freight mode
              </FieldLabel>
              <SelectInput
                id="freightMode"
                value={draft.freightMode}
                onChange={(e) =>
                  updateField("freightMode", e.target.value as "air" | "sea" | "undecided")
                }
              >
                <option value="sea">Sea freight (barrels, household, commercial)</option>
                <option value="air">Air freight (urgent parcels, documents)</option>
                <option value="undecided">Not sure â€” advise me</option>
              </SelectInput>
            </div>

            <div>
              <FieldLabel
                htmlFor="itemDescription"
                required
                hint="List what you are sending (e.g. 2 standard barrels of clothes and groceries, 1 TV)"
              >
                Item description
              </FieldLabel>
              <TextareaInput
                id="itemDescription"
                rows={4}
                value={draft.itemDescription}
                onChange={(e) => updateField("itemDescription", e.target.value)}
                error={fieldErrors.itemDescription?.[0]}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="quantity">Quantity / boxes</FieldLabel>
                <TextInput
                  id="quantity"
                  type="number"
                  min={1}
                  value={draft.quantity}
                  onChange={(e) => updateField("quantity", e.target.value)}
                  placeholder="e.g. 2"`r`n                  max={9999}
                />
              </div>
              <div>
                <FieldLabel htmlFor="estWeightKg">Est. weight (kg)</FieldLabel>
                <TextInput
                  id="estWeightKg"
                  type="number"
                  step="0.1"
                  value={draft.estWeightKg}
                  onChange={(e) => updateField("estWeightKg", e.target.value)}
                  placeholder="Optional"`r`n                  max={100000}
                />
              </div>
              <div>
                <FieldLabel htmlFor="estDimensions">Est. dimensions</FieldLabel>
                <TextInput
                  id="estDimensions"
                  value={draft.estDimensions}
                  onChange={(e) => updateField("estDimensions", e.target.value)}
                  placeholder="e.g. 60x50x80 cm"`r`n                  maxLength={80}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="quotePhotos" hint="Optional photos of items or boxes (JPG/PNG/WebP, max 5MB each, up to 5 files)">
                Item photos (optional)
              </FieldLabel>
              <input
                id="quotePhotos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  setPhotoError(null);
                  const files = Array.from(e.target.files ?? []);
                  const oversized = files.find((f) => f.size > 5 * 1024 * 1024);
                  if (oversized) {
                    setPhotoError(`"${oversized.name}" exceeds 5MB.`);
                    return;
                  }
                  setPhotoFiles(files.slice(0, 5).map((f) => ({ name: f.name, size: f.size })));
                }}
                className="block w-full text-sm text-[#56627A] file:mr-3 file:rounded-[6px] file:border file:border-[#D8DCE6] file:bg-[#EEF2F8] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0A2463]"
              />
              {photoError ? <p className="mt-1 text-xs text-[#B3141F]">{photoError}</p> : null}
              {photoFiles.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-[#0E1A33]">
                  {photoFiles.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded bg-[#FAF7F0] px-2.5 py-1 border border-[#D8DCE6]">
                      <span className="truncate">{f.name} ({Math.round(f.size / 1024)} KB)</span>
                      <button
                        type="button"
                        onClick={() => setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="ml-2 text-[#B3141F] font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                â† Back
              </Button>
              <Button type="button" variant="secondary" onClick={() => goToStep(3)}>
                Next: Delivery â†’
              </Button>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="originCity" required>
                  UK origin town / postcode
                </FieldLabel>
                <TextInput
                  id="originCity"
                  value={draft.originCity}
                  onChange={(e) => updateField("originCity", e.target.value)}
                  placeholder="e.g. Luton LU7 or London SE15"`r`n                  maxLength={120}
                  error={fieldErrors.originCity?.[0]}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="destinationCity" required>
                  Ghana destination city / town
                </FieldLabel>
                <TextInput
                  id="destinationCity"
                  value={draft.destinationCity}
                  onChange={(e) => updateField("destinationCity", e.target.value)}
                  placeholder="e.g. Accra, Kumasi, Takoradi"`r`n                  maxLength={120}
                  error={fieldErrors.destinationCity?.[0]}
                  required
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="destinationRegion">Ghana region (optional)</FieldLabel>
              <TextInput
                id="destinationRegion"
                value={draft.destinationRegion}
                onChange={(e) => updateField("destinationRegion", e.target.value)}
                placeholder="e.g. Greater Accra, Ashanti, Eastern"`r`n                maxLength={80}
              />
            </div>

            <div>
              <FieldLabel htmlFor="notes">Additional notes (optional)</FieldLabel>
              <TextareaInput
                id="notes"
                rows={3}
                value={draft.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Collection preferences, fragile items, or procurement links"`r`n                maxLength={1000}
              />
            </div>

            <div className="space-y-3 border-t border-[#D8DCE6] pt-4 text-sm">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#0A2463]"
                  required
                />
                <span>
                  I accept the{" "}
                  <Link href="/terms" target="_blank" className="underline font-semibold text-[#0A2463]">
                    Shipping Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link href="/prohibited-items" target="_blank" className="underline font-semibold text-[#0A2463]">
                    Prohibited Items Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.termsAccepted?.[0] ? (
                <p className="text-xs text-[#B3141F]">{fieldErrors.termsAccepted[0]}</p>
              ) : null}

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#0A2463]"
                />
                <span className="text-[#56627A]">
                  Send me quote and shipment updates on WhatsApp (optional, withdraw any time).
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsOptIn}
                  onChange={(e) => setSmsOptIn(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#0A2463]"
                />
                <span className="text-[#56627A]">
                  Send me quote and shipment updates by SMS (optional).
                </span>
              </label>
            </div>

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => goToStep(2)}>
                â† Back
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Submit quote request
              </Button>
            </div>
          </>
        ) : null}
      </form>
    </div>
  );
}



