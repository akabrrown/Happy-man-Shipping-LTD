"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { PasswordSchema, SavedAddressSchema, UpdateCustomerProfileSchema } from "@hms/types";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface SavedAddressItem {
  id: string;
  label: string | null;
  line1: string;
  line2: string | null;
  city: string;
  postcode: string | null;
  country: string;
}

interface DataRequestItem {
  id: string;
  kind: "deletion" | "export" | "withdraw_consent" | "correction";
  status: "open" | "in_progress" | "completed" | "refused";
  note: string | null;
  created_at: string;
}

function AccountSettingsInner() {
  const searchParams = useSearchParams();
  const isRecoveryMode = searchParams.get("mode") === "recovery";

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Profile state
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileErrors, setProfileErrors] = React.useState<Record<string, string | undefined>>({});
  const [profileNotice, setProfileNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  // Saved UK pickup addresses
  const [addresses, setAddresses] = React.useState<SavedAddressItem[]>([]);
  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [addrForm, setAddrForm] = React.useState({
    label: "Home pickup",
    line1: "",
    line2: "",
    city: "",
    postcode: "",
  });
  const [addrErrors, setAddrErrors] = React.useState<Record<string, string | undefined>>({});
  const [savingAddr, setSavingAddr] = React.useState(false);
  const [addrNotice, setAddrNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  // Password update state
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwErrors, setPwErrors] = React.useState<{ newPassword?: string; confirmPassword?: string }>(
    {}
  );
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordNotice, setPasswordNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  // Consents state
  const [serviceConsents, setServiceConsents] = React.useState({
    whatsapp: false,
    sms: false,
    email: true,
  });
  const [marketingConsents, setMarketingConsents] = React.useState({
    whatsapp: false,
    sms: false,
    email: false,
  });
  const [consentSaved, setConsentSaved] = React.useState<string | null>(null);

  // GDPR / DPA Data Requests
  const [dataRequests, setDataRequests] = React.useState<DataRequestItem[]>([]);
  const [activeShipmentCount, setActiveShipmentCount] = React.useState(0);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [deleteReason, setDeleteReason] = React.useState("");
  const [submittingDataReq, setSubmittingDataReq] = React.useState<string | null>(null);
  const [privacyNotice, setPrivacyNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      setLoading(true);
      setLoadError(null);
      try {
        const [profRes, consRes, reqRes] = await Promise.all([
          fetch("/api/v1/account/profile"),
          fetch("/api/v1/consents"),
          fetch("/api/v1/account/data-requests"),
        ]);

        if (cancelled) return;

        if (profRes.ok) {
          const profData = await profRes.json();
          setFullName(profData.customer?.fullName ?? "");
          setEmail(profData.customer?.email ?? "");
          setPhone(profData.customer?.phone ?? "");
          setCompanyName(profData.customer?.companyName ?? "");
          setAddresses(profData.addresses ?? []);
        } else {
          setLoadError("Could not load your profile settings.");
        }

        if (consRes.ok) {
          const consData = await consRes.json();
          if (consData.serviceUpdates) setServiceConsents(consData.serviceUpdates);
          if (consData.marketing) setMarketingConsents(consData.marketing);
        }

        if (reqRes.ok) {
          const reqData = await reqRes.json();
          setDataRequests(reqData.requests ?? []);
          setActiveShipmentCount(reqData.activeShipmentCount ?? 0);
        }

        setLoading(false);
      } catch {
        if (!cancelled) {
          setLoadError("Network error while loading account settings.");
          setLoading(false);
        }
      }
    }
    void loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const parsed = UpdateCustomerProfileSchema.safeParse({ fullName, phone, companyName });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      setProfileErrors({
        fullName: flat.fullName?.[0],
        phone: flat.phone?.[0],
        companyName: flat.companyName?.[0],
      });
      return;
    }

    setSavingProfile(true);
    setProfileNotice(null);
    setProfileErrors({});
    try {
      const res = await fetch("/api/v1/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, companyName }),
      });
      const data = await res.json();
      setSavingProfile(false);
      if (!res.ok) {
        if (data.error?.fields) {
          const next: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(data.error.fields as Record<string, string[]>)) {
            next[k] = v?.[0];
          }
          setProfileErrors(next);
        }
        setProfileNotice({
          tone: "problem",
          text: data.error?.message ?? "Could not save profile changes.",
        });
        return;
      }
      setPhone(data.customer?.phone ?? phone);
      setProfileNotice({ tone: "good", text: "Profile details updated." });
    } catch {
      setSavingProfile(false);
      setProfileNotice({ tone: "problem", text: "Network error saving profile." });
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    const parsed = SavedAddressSchema.safeParse({ ...addrForm, country: "GB" });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      setAddrErrors({
        label: flat.label?.[0],
        line1: flat.line1?.[0],
        line2: flat.line2?.[0],
        city: flat.city?.[0],
        postcode: flat.postcode?.[0],
      });
      return;
    }

    setSavingAddr(true);
    setAddrNotice(null);
    setAddrErrors({});
    try {
      const res = await fetch("/api/v1/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...addrForm, country: "GB" }),
      });
      const data = await res.json();
      setSavingAddr(false);
      if (!res.ok) {
        if (data.error?.fields) {
          const next: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(data.error.fields as Record<string, string[]>)) {
            next[k] = v?.[0];
          }
          setAddrErrors(next);
        }
        setAddrNotice({
          tone: "problem",
          text: data.error?.message ?? "Check your UK pickup address fields.",
        });
        return;
      }
      setAddresses((prev) => [data.address, ...prev]);
      setAddrForm({ label: "Home pickup", line1: "", line2: "", city: "", postcode: "" });
      setShowAddressForm(false);
      setAddrNotice({ tone: "good", text: "UK pickup address saved." });
    } catch {
      setSavingAddr(false);
      setAddrNotice({ tone: "problem", text: "Network error saving address." });
    }
  }

  async function handleDeleteAddress(id: string) {
    setAddrNotice(null);
    try {
      const res = await fetch(`/api/v1/account/addresses/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setAddrNotice({
          tone: "problem",
          text: data.error?.message ?? "Could not remove address.",
        });
        return;
      }
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch {
      setAddrNotice({ tone: "problem", text: "Network error removing address." });
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordNotice(null);
    const check = PasswordSchema.safeParse(newPassword);
    const nextPwErrors: { newPassword?: string; confirmPassword?: string } = {};
    if (!check.success) {
      nextPwErrors.newPassword =
        check.error.issues[0]?.message ?? "Password must be 8–128 characters.";
    }
    if (!confirmPassword) {
      nextPwErrors.confirmPassword = "Confirm your new password";
    } else if (newPassword !== confirmPassword) {
      nextPwErrors.confirmPassword = "New passwords do not match";
    }
    if (nextPwErrors.newPassword || nextPwErrors.confirmPassword) {
      setPwErrors(nextPwErrors);
      return;
    }

    setPwErrors({});
    setSavingPassword(true);
    try {
      const supabase = createBrowserSupabase();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      setSavingPassword(false);
      if (error) {
        setPasswordNotice({ tone: "problem", text: error.message });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice({ tone: "good", text: "Your password has been updated." });
    } catch {
      setSavingPassword(false);
      setPasswordNotice({ tone: "problem", text: "Network error updating password." });
    }
  }

  async function toggleConsent(
    channel: "whatsapp" | "sms" | "email",
    purpose: "service_updates" | "marketing",
    granted: boolean
  ) {
    if (purpose === "service_updates") {
      setServiceConsents((prev) => ({ ...prev, [channel]: granted }));
    } else {
      setMarketingConsents((prev) => ({ ...prev, [channel]: granted }));
    }
    setConsentSaved(null);
    try {
      const res = await fetch("/api/v1/consents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, purpose, granted }),
      });
      if (res.ok) {
        setConsentSaved("Notification preferences saved.");
      }
    } catch {
      // Revert optimistic state on failure
      if (purpose === "service_updates") {
        setServiceConsents((prev) => ({ ...prev, [channel]: !granted }));
      } else {
        setMarketingConsents((prev) => ({ ...prev, [channel]: !granted }));
      }
    }
  }

  async function submitDataRequest(kind: "export" | "deletion", note?: string) {
    setSubmittingDataReq(kind);
    setPrivacyNotice(null);
    try {
      const res = await fetch("/api/v1/account/data-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, note }),
      });
      const data = await res.json();
      setSubmittingDataReq(null);
      if (!res.ok) {
        setPrivacyNotice({
          tone: "problem",
          text: data.error?.message ?? "Could not submit your privacy request.",
        });
        return;
      }
      setDataRequests((prev) => [data.request, ...prev]);
      setConfirmDeleteOpen(false);
      setDeleteReason("");
      setPrivacyNotice({
        tone: "good",
        text:
          kind === "export"
            ? "Your personal data export request has been logged and assigned to our Data Protection lead."
            : "Your account deletion request has been logged. Statutory invoices are retained as required by UK and Ghana tax law while personal identifiers are anonymised.",
      });
    } catch {
      setSubmittingDataReq(null);
      setPrivacyNotice({ tone: "problem", text: "Network error submitting privacy request." });
    }
  }

  if (loading) {
    return (
      <div className="max-w-[720px] space-y-4" role="status" aria-label="Loading account settings">
        <div className="h-9 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
        <div className="h-56 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
        <div className="h-44 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
      </div>
    );
  }

  return (
    <div className="max-w-[720px] space-y-8">
      <div>
        <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
          Profile, Security &amp; GDPR / DPA Rights
        </p>
        <h1 className="font-display text-3xl text-[#0A2463]">Account &amp; privacy settings</h1>
      </div>

      {loadError ? (
        <AlertPanel tone="problem" title="Settings load issue">
          {loadError}
        </AlertPanel>
      ) : null}

      {isRecoveryMode ? (
        <AlertPanel tone="good" title="Recovery session active">
          Set your new password in the Password &amp; security card below to finish recovering your account.
        </AlertPanel>
      ) : null}

      {/* 1. Profile Details */}
      <form
        noValidate
        onSubmit={handleSaveProfile}
        className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4"
      >
        <h2 className="font-display text-xl text-[#0A2463]">Personal &amp; sender profile</h2>

        {profileNotice ? (
          <AlertPanel
            tone={profileNotice.tone}
            title={profileNotice.tone === "good" ? "Saved" : "Update failed"}
          >
            {profileNotice.text}
          </AlertPanel>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="prof-name" required>
              Full name
            </FieldLabel>
            <TextInput
              id="prof-name"
              value={fullName}
              error={profileErrors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (profileErrors.fullName) setProfileErrors((p) => ({ ...p, fullName: undefined }));
              }}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-email">Verified email</FieldLabel>
            <TextInput id="prof-email" value={email} disabled className="bg-[#EEF2F8]/60" />
          </div>
          <div>
            <FieldLabel htmlFor="prof-phone">UK or Ghana phone</FieldLabel>
            <TextInput
              id="prof-phone"
              type="tel"
              placeholder="+44 7414 463551 or +233 55 612 1881"
              value={phone}
              error={profileErrors.phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (profileErrors.phone) setProfileErrors((p) => ({ ...p, phone: undefined }));
              }}
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-company">Company name (optional)</FieldLabel>
            <TextInput
              id="prof-company"
              placeholder="For commercial cargo shippers"
              value={companyName}
              error={profileErrors.companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (profileErrors.companyName) setProfileErrors((p) => ({ ...p, companyName: undefined }));
              }}
            />
          </div>
        </div>

        <Button type="submit" variant="primary" loading={savingProfile}>
          Save profile details
        </Button>
      </form>

      {/* 2. Saved UK Pickup Addresses */}
      <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-[#0A2463]">Saved UK pickup addresses</h2>
            <p className="text-xs text-[#56627A]">
              Used to pre-fill home collection bookings across England, Scotland, and Wales.
            </p>
          </div>
          {!showAddressForm ? (
            <Button type="button" variant="outline" onClick={() => setShowAddressForm(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Add UK address
            </Button>
          ) : null}
        </div>

        {addrNotice ? (
          <AlertPanel
            tone={addrNotice.tone}
            title={addrNotice.tone === "good" ? "Updated" : "Address issue"}
          >
            {addrNotice.text}
          </AlertPanel>
        ) : null}

        {showAddressForm ? (
          <form
            noValidate
            onSubmit={handleAddAddress}
            className="rounded-[8px] border border-[#D8DCE6] bg-[#FAF7F0] p-4 space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="addr-label">Label</FieldLabel>
                <TextInput
                  id="addr-label"
                  value={addrForm.label}
                  error={addrErrors.label}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, label: e.target.value }));
                    if (addrErrors.label) setAddrErrors((p) => ({ ...p, label: undefined }));
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="addr-postcode" required>
                  UK postcode
                </FieldLabel>
                <TextInput
                  id="addr-postcode"
                  placeholder="e.g. LU7 9HL"
                  value={addrForm.postcode}
                  error={addrErrors.postcode}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, postcode: e.target.value }));
                    if (addrErrors.postcode) setAddrErrors((p) => ({ ...p, postcode: undefined }));
                  }}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="addr-line1" required>
                  Address line 1
                </FieldLabel>
                <TextInput
                  id="addr-line1"
                  value={addrForm.line1}
                  error={addrErrors.line1}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, line1: e.target.value }));
                    if (addrErrors.line1) setAddrErrors((p) => ({ ...p, line1: undefined }));
                  }}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="addr-line2">Address line 2</FieldLabel>
                <TextInput
                  id="addr-line2"
                  value={addrForm.line2}
                  error={addrErrors.line2}
                  onChange={(e) => setAddrForm((f) => ({ ...f, line2: e.target.value }))}
                />
              </div>
              <div>
                <FieldLabel htmlFor="addr-city" required>
                  Town / City
                </FieldLabel>
                <TextInput
                  id="addr-city"
                  value={addrForm.city}
                  error={addrErrors.city}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, city: e.target.value }));
                    if (addrErrors.city) setAddrErrors((p) => ({ ...p, city: undefined }));
                  }}
                  required
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" loading={savingAddr}>
                Save address
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddressForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {addresses.length === 0 ? (
          <p className="text-sm text-[#56627A]">No saved UK pickup addresses yet.</p>
        ) : (
          <div className="space-y-2">
            {addresses.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#EEF2F8] px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#0A2463]">{a.label ?? "UK Address"}</p>
                  <p className="text-xs text-[#56627A]">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}, {a.city}
                    {a.postcode ? ` ${a.postcode}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(a.id)}
                  aria-label={`Remove ${a.label ?? a.line1}`}
                  className="inline-flex min-h-[34px] items-center rounded-[6px] border border-[#D8DCE6] px-2.5 text-xs text-[#B3141F] hover:bg-[#B3141F]/[0.06] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Password & Security */}
      <form
        noValidate
        onSubmit={handleUpdatePassword}
        className={`rounded-[12px] border bg-white p-6 space-y-4 ${
          isRecoveryMode ? "border-[#0A2463] ring-2 ring-[#0A2463]/15" : "border-[#D8DCE6]"
        }`}
      >
        <h2 className="font-display text-xl text-[#0A2463]">Password &amp; security</h2>

        {passwordNotice ? (
          <AlertPanel
            tone={passwordNotice.tone}
            title={passwordNotice.tone === "good" ? "Password updated" : "Password error"}
          >
            {passwordNotice.text}
          </AlertPanel>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="new-pw" required>
              New password (8–128 characters)
            </FieldLabel>
            <TextInput
              id="new-pw"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={newPassword}
              error={pwErrors.newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (pwErrors.newPassword) setPwErrors((p) => ({ ...p, newPassword: undefined }));
              }}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="confirm-pw" required>
              Confirm new password
            </FieldLabel>
            <TextInput
              id="confirm-pw"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              error={pwErrors.confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (pwErrors.confirmPassword)
                  setPwErrors((p) => ({ ...p, confirmPassword: undefined }));
              }}
              required
            />
          </div>
        </div>

        <Button type="submit" variant="primary" loading={savingPassword}>
          Update password
        </Button>
      </form>

      {/* 4. Notification Consents */}
      <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <h2 className="font-display text-xl text-[#0A2463]">Notification channels</h2>
        {consentSaved ? (
          <AlertPanel tone="good" title="Preferences saved">
            {consentSaved}
          </AlertPanel>
        ) : null}

        <div className="space-y-3">
          <p className="font-condensed text-xs uppercase tracking-wider text-[#56627A]">
            Shipment &amp; Customs Milestones
          </p>
          <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm font-medium text-[#0E1A33]">
              WhatsApp shipment status alerts
            </span>
            <input
              type="checkbox"
              checked={serviceConsents.whatsapp}
              onChange={(e) => void toggleConsent("whatsapp", "service_updates", e.target.checked)}
              className="h-5 w-5 accent-[#0A2463]"
            />
          </label>
          <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm font-medium text-[#0E1A33]">SMS shipment status alerts</span>
            <input
              type="checkbox"
              checked={serviceConsents.sms}
              onChange={(e) => void toggleConsent("sms", "service_updates", e.target.checked)}
              className="h-5 w-5 accent-[#0A2463]"
            />
          </label>
          <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm font-medium text-[#0E1A33]">
              Email shipment &amp; invoice updates
            </span>
            <input
              type="checkbox"
              checked={serviceConsents.email}
              onChange={(e) => void toggleConsent("email", "service_updates", e.target.checked)}
              className="h-5 w-5 accent-[#0A2463]"
            />
          </label>
        </div>

        <div className="border-t border-[#EEF2F8] pt-3 space-y-3">
          <p className="font-condensed text-xs uppercase tracking-wider text-[#56627A]">
            Departure Schedules &amp; Seasonal Offers (Optional)
          </p>
          <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm font-medium text-[#0E1A33]">
              Email departure reminders &amp; announcements
            </span>
            <input
              type="checkbox"
              checked={marketingConsents.email}
              onChange={(e) => void toggleConsent("email", "marketing", e.target.checked)}
              className="h-5 w-5 accent-[#0A2463]"
            />
          </label>
        </div>
      </div>

      {/* 5. Privacy Rights, Legal Policies & Account Deletion */}
      <div className="rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4">
        <h2 className="font-display text-xl text-[#0A2463]">Data rights &amp; legal policies</h2>
        <p className="text-sm text-[#56627A]">
          Under UK GDPR and the Ghana Data Protection Act (Act 843), you can request a copy of your personal data or request account deletion at any time. Review our{" "}
          <Link href="/privacy" className="font-semibold underline text-[#0A2463]">
            Privacy Policy
          </Link>
          ,{" "}
          <Link href="/terms" className="font-semibold underline text-[#0A2463]">
            Terms &amp; Conditions
          </Link>
          , and{" "}
          <Link href="/cookies" className="font-semibold underline text-[#0A2463]">
            Cookie Policy
          </Link>{" "}
          for third-party processor details (Supabase, Stripe, Paystack, Resend, WhatsApp Cloud API).
        </p>

        {privacyNotice ? (
          <AlertPanel
            tone={privacyNotice.tone}
            title={privacyNotice.tone === "good" ? "Request recorded" : "Request error"}
          >
            {privacyNotice.text}
          </AlertPanel>
        ) : null}

        {dataRequests.length > 0 ? (
          <div className="rounded-[8px] border border-[#EEF2F8] bg-[#FAF7F0] p-4 space-y-2">
            <p className="font-condensed text-xs uppercase tracking-wider text-[#56627A]">
              Submitted privacy requests
            </p>
            {dataRequests.map((dr) => (
              <div key={dr.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold uppercase text-[#0A2463]">
                  {dr.kind.replace("_", " ")}
                </span>
                <span className="font-data tabular-nums text-[#56627A]">
                  {dr.status.toUpperCase()} · {dr.created_at.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            loading={submittingDataReq === "export"}
            onClick={() => void submitDataRequest("export")}
          >
            Request personal data export
          </Button>
          {!confirmDeleteOpen ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Request account deletion
            </Button>
          ) : null}
        </div>

        {confirmDeleteOpen ? (
          <div className="rounded-[10px] border border-[#B3141F] bg-[#B3141F]/[0.03] p-4 space-y-3">
            <p className="text-sm font-semibold text-[#B3141F]">
              Confirm account &amp; personal data deletion request
            </p>
            <p className="text-xs text-[#56627A]">
              Removing your account anonymises your profile, saved recipients, and addresses while retaining statutory financial invoices required by UK and Ghana tax law.
              {activeShipmentCount > 0
                ? ` You currently have ${activeShipmentCount} active shipment(s) in transit — final anonymisation completes automatically once delivery finishes.`
                : ""}
            </p>
            <TextInput
              placeholder="Optional note for our Data Protection lead"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="danger"
                loading={submittingDataReq === "deletion"}
                onClick={() => void submitDataRequest("deletion", deleteReason)}
              >
                Confirm deletion request
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDeleteOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function AccountSettingsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="max-w-[720px] space-y-4">
          <div className="h-9 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
          <div className="h-56 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
        </div>
      }
    >
      <AccountSettingsInner />
    </React.Suspense>
  );
}
