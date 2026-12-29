"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import {
  PasswordSchema,
  SavedAddressSchema,
  UpdateCustomerProfileSchema,
  inferCustomerRegion,
  type CustomerRegion,
} from "@hms/types";
import {
  AlertPanel,
  Button,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

interface SavedAddressItem {
  id: string;
  label: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region?: string | null;
  postcode: string | null;
  country: string;
  landmark?: string | null;
  digital_address?: string | null;
}

interface DataRequestItem {
  id: string;
  kind: "deletion" | "export" | "withdraw_consent" | "correction";
  status: "open" | "in_progress" | "completed" | "refused";
  note: string | null;
  created_at: string;
}

function ToggleSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[#0E1A33] cursor-pointer"
        >
          {label}
        </label>
        <p className="text-xs text-[#56627A]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? "bg-[#0A2463]" : "bg-[#CBD3E1]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-[3px]"
          }`}
        />
      </button>
    </div>
  );
}

function AccountSettingsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRecoveryMode = searchParams.get("mode") === "recovery";

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [portalRegion, setPortalRegion] = React.useState<CustomerRegion>("GB");
  const [savingRegion, setSavingRegion] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileErrors, setProfileErrors] = React.useState<
    Record<string, string | undefined>
  >({});
  const [profileNotice, setProfileNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  const [addresses, setAddresses] = React.useState<SavedAddressItem[]>([]);
  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [addrForm, setAddrForm] = React.useState({
    country: "GB" as CustomerRegion,
    label: "Home pickup",
    line1: "",
    line2: "",
    city: "",
    region: "",
    postcode: "",
    digitalAddress: "",
    landmark: "",
  });
  const [addrErrors, setAddrErrors] = React.useState<
    Record<string, string | undefined>
  >({});
  const [savingAddr, setSavingAddr] = React.useState(false);
  const [addrNotice, setAddrNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pwErrors, setPwErrors] = React.useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordNotice, setPasswordNotice] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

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

  const [dataRequests, setDataRequests] = React.useState<DataRequestItem[]>([]);
  const [activeShipmentCount, setActiveShipmentCount] = React.useState(0);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [deleteReason, setDeleteReason] = React.useState("");
  const [submittingDataReq, setSubmittingDataReq] = React.useState<
    string | null
  >(null);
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
          const loadedPhone = profData.customer?.phone ?? "";
          setFullName(profData.customer?.fullName ?? "");
          setEmail(profData.customer?.email ?? "");
          setPhone(loadedPhone);
          setCompanyName(profData.customer?.companyName ?? "");
          setAddresses(profData.addresses ?? []);

          try {
            const sb = createBrowserSupabase();
            const { data: sessionData } = await sb.auth.getSession();
            const explicit =
              typeof sessionData.session?.user?.user_metadata
                ?.preferred_region === "string"
                ? sessionData.session.user.user_metadata.preferred_region
                : null;
            const resolved = inferCustomerRegion(loadedPhone, explicit);
            setPortalRegion(resolved);
            setAddrForm((prev) => ({
              ...prev,
              country: resolved,
              label: resolved === "GH" ? "Ghana delivery" : "UK pickup",
            }));
          } catch {
            setPortalRegion(inferCustomerRegion(loadedPhone));
          }
        } else {
          setLoadError("Could not load your profile settings.");
        }

        if (consRes.ok) {
          const consData = await consRes.json();
          if (consData.serviceUpdates)
            setServiceConsents(consData.serviceUpdates);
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
    const parsed = UpdateCustomerProfileSchema.safeParse({
      fullName,
      phone,
      companyName,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<
        string,
        string[] | undefined
      >;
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
          for (const [k, v] of Object.entries(
            data.error.fields as Record<string, string[]>
          )) {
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
      setProfileNotice({
        tone: "problem",
        text: "Network error saving profile.",
      });
    }
  }

  async function handleRegionSwitch(nextRegion: CustomerRegion) {
    if (nextRegion === portalRegion || savingRegion) return;
    setSavingRegion(true);
    setProfileNotice(null);
    try {
      const supabase = createBrowserSupabase();
      const { error } = await supabase.auth.updateUser({
        data: { preferred_region: nextRegion },
      });
      setSavingRegion(false);
      if (error) {
        setProfileNotice({ tone: "problem", text: error.message });
        return;
      }
      setPortalRegion(nextRegion);
      setAddrForm((f) => ({
        ...f,
        country: nextRegion,
        label: nextRegion === "GH" ? "Ghana delivery" : "UK pickup",
      }));
      setProfileNotice({
        tone: "good",
        text:
          nextRegion === "GH"
            ? "Switched to Ghana Receiver & Shopper view (Nsawam branch, GHS/MoMo payments & incoming parcels first)."
            : "Switched to UK Sender view (LU7 9HL warehouse, GBP/Stripe payments & outbound bookings first).",
      });
      router.refresh();
    } catch {
      setSavingRegion(false);
      setProfileNotice({
        tone: "problem",
        text: "Unable to switch portal region right now.",
      });
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    const parsed = SavedAddressSchema.safeParse(addrForm);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<
        string,
        string[] | undefined
      >;
      setAddrErrors({
        label: flat.label?.[0],
        line1: flat.line1?.[0],
        line2: flat.line2?.[0],
        city: flat.city?.[0],
        region: flat.region?.[0],
        postcode: flat.postcode?.[0],
        digitalAddress: flat.digitalAddress?.[0],
        landmark: flat.landmark?.[0],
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
        body: JSON.stringify(addrForm),
      });
      const data = await res.json();
      setSavingAddr(false);
      if (!res.ok) {
        if (data.error?.fields) {
          const next: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(
            data.error.fields as Record<string, string[]>
          )) {
            next[k] = v?.[0];
          }
          setAddrErrors(next);
        }
        setAddrNotice({
          tone: "problem",
          text: data.error?.message ?? "Check your address fields.",
        });
        return;
      }
      setAddresses((prev) => [data.address, ...prev]);
      setAddrForm({
        country: portalRegion,
        label: portalRegion === "GH" ? "Ghana delivery" : "UK pickup",
        line1: "",
        line2: "",
        city: "",
        region: "",
        postcode: "",
        digitalAddress: "",
        landmark: "",
      });
      setShowAddressForm(false);
      setAddrNotice({
        tone: "good",
        text:
          addrForm.country === "GH"
            ? "Ghana delivery address saved."
            : "UK pickup address saved.",
      });
    } catch {
      setSavingAddr(false);
      setAddrNotice({ tone: "problem", text: "Network error saving address." });
    }
  }

  async function handleDeleteAddress(id: string) {
    setAddrNotice(null);
    try {
      const res = await fetch(
        `/api/v1/account/addresses/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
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
      setAddrNotice({
        tone: "problem",
        text: "Network error removing address.",
      });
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
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      setSavingPassword(false);
      if (error) {
        setPasswordNotice({ tone: "problem", text: error.message });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice({
        tone: "good",
        text: "Your password has been updated.",
      });
    } catch {
      setSavingPassword(false);
      setPasswordNotice({
        tone: "problem",
        text: "Network error updating password.",
      });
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
      setPrivacyNotice({
        tone: "problem",
        text: "Network error submitting privacy request.",
      });
    }
  }

  if (loading) {
    return (
      <div
        className="space-y-4"
        role="status"
        aria-label="Loading account settings"
      >
        <div className="h-12 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
        <div className="h-56 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
        <div className="h-44 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Account &amp; privacy settings
          </h1>
          <p className="text-sm text-[#56627A]">
            Manage your corridor view, saved UK/Ghana addresses, WhatsApp alerts, and data rights.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#EEF2F8] px-3 py-1 text-xs font-semibold text-[#0A2463] shrink-0">
          {portalRegion === "GH" ? "Ghana · GHS" : "UK · GBP"}
        </span>
      </header>

      {loadError ? (
        <AlertPanel tone="problem" title="Settings load issue">
          {loadError}
        </AlertPanel>
      ) : null}

      {isRecoveryMode ? (
        <AlertPanel tone="good" title="Recovery session active">
          Set your new password in the Password &amp; security section below to finish recovering your account.
        </AlertPanel>
      ) : null}

      {/* 1. Profile & Corridor View */}
      <form
        noValidate
        onSubmit={handleSaveProfile}
        className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5"
      >
        <div className="border-b border-[#EEF1F6] pb-4">
          <h2 className="font-display text-lg text-[#0A2463]">
            Profile &amp; corridor view
          </h2>
          <p className="text-xs text-[#56627A]">
            Choose how your portal prioritises branches, currency, and shipments.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={savingRegion}
            onClick={() => void handleRegionSwitch("GH")}
            className={`rounded-[10px] border p-4 text-left transition-colors cursor-pointer ${
              portalRegion === "GH"
                ? "border-[#0A2463] bg-[#F7F9FD]"
                : "border-[#E4E7EE] bg-white hover:border-[#0A2463]/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0E1A33]">
                Ghana Receiver &amp; Shopper (+233)
              </span>
              {portalRegion === "GH" ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0A2463] text-white">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-[#56627A]">
              Prioritises incoming UK parcels, Paystack Mobile Money (GHS), GhanaPostGPS, and Nsawam branch support.
            </p>
          </button>

          <button
            type="button"
            disabled={savingRegion}
            onClick={() => void handleRegionSwitch("GB")}
            className={`rounded-[10px] border p-4 text-left transition-colors cursor-pointer ${
              portalRegion === "GB"
                ? "border-[#0A2463] bg-[#F7F9FD]"
                : "border-[#E4E7EE] bg-white hover:border-[#0A2463]/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0E1A33]">
                UK Sender (+44)
              </span>
              {portalRegion === "GB" ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0A2463] text-white">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-[#56627A]">
              Prioritises outbound bookings, Stripe UK Card (GBP), LU7 9HL drop-off, and UK collection.
            </p>
          </button>
        </div>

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
                if (profileErrors.fullName)
                  setProfileErrors((p) => ({ ...p, fullName: undefined }));
              }}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-email">Verified email</FieldLabel>
            <TextInput
              id="prof-email"
              value={email}
              disabled
              className="bg-[#F5F7FB]"
            />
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
                if (profileErrors.phone)
                  setProfileErrors((p) => ({ ...p, phone: undefined }));
              }}
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-company">
              Company name (optional)
            </FieldLabel>
            <TextInput
              id="prof-company"
              placeholder="For commercial cargo shippers"
              value={companyName}
              error={profileErrors.companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (profileErrors.companyName)
                  setProfileErrors((p) => ({ ...p, companyName: undefined }));
              }}
            />
          </div>
        </div>

        <Button type="submit" variant="primary" loading={savingProfile}>
          Save profile details
        </Button>
      </form>

      {/* 2. Saved UK & Ghana Addresses */}
      <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1F6] pb-4">
          <div>
            <h2 className="font-display text-lg text-[#0A2463]">
              Saved UK &amp; Ghana addresses
            </h2>
            <p className="text-xs text-[#56627A]">
              Save UK pickup addresses or your Ghana delivery addresses with GhanaPostGPS.
            </p>
          </div>
          {!showAddressForm ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddressForm(true)}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Add address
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
            className="border-b border-[#EEF1F6] pb-5 space-y-4"
          >
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="addr-country" required>
                  Country
                </FieldLabel>
                <SelectInput
                  id="addr-country"
                  value={addrForm.country}
                  onChange={(e) => {
                    const nextCountry = e.target.value as CustomerRegion;
                    setAddrForm((f) => ({
                      ...f,
                      country: nextCountry,
                      label:
                        nextCountry === "GH" ? "Ghana delivery" : "UK pickup",
                    }));
                  }}
                >
                  <option value="GB">United Kingdom (Pickup)</option>
                  <option value="GH">Ghana (Delivery)</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="addr-label">Label</FieldLabel>
                <TextInput
                  id="addr-label"
                  value={addrForm.label}
                  error={addrErrors.label}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, label: e.target.value }));
                    if (addrErrors.label)
                      setAddrErrors((p) => ({ ...p, label: undefined }));
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="addr-line1" required>
                  {addrForm.country === "GH"
                    ? "House / Street description"
                    : "Address line 1"}
                </FieldLabel>
                <TextInput
                  id="addr-line1"
                  value={addrForm.line1}
                  error={addrErrors.line1}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, line1: e.target.value }));
                    if (addrErrors.line1)
                      setAddrErrors((p) => ({ ...p, line1: undefined }));
                  }}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="addr-city" required>
                  Town / City
                </FieldLabel>
                <TextInput
                  id="addr-city"
                  placeholder={
                    addrForm.country === "GH"
                      ? "e.g. Accra, Kumasi, Tema"
                      : "e.g. Luton, London"
                  }
                  value={addrForm.city}
                  error={addrErrors.city}
                  onChange={(e) => {
                    setAddrForm((f) => ({ ...f, city: e.target.value }));
                    if (addrErrors.city)
                      setAddrErrors((p) => ({ ...p, city: undefined }));
                  }}
                  required
                />
              </div>
              {addrForm.country === "GB" ? (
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
                      if (addrErrors.postcode)
                        setAddrErrors((p) => ({ ...p, postcode: undefined }));
                    }}
                    required
                  />
                </div>
              ) : (
                <div>
                  <FieldLabel htmlFor="addr-gps">
                    GhanaPostGPS digital address
                  </FieldLabel>
                  <TextInput
                    id="addr-gps"
                    placeholder="e.g. GA-184-9021"
                    value={addrForm.digitalAddress}
                    error={addrErrors.digitalAddress}
                    onChange={(e) =>
                      setAddrForm((f) => ({
                        ...f,
                        digitalAddress: e.target.value,
                      }))
                    }
                  />
                </div>
              )}
              {addrForm.country === "GH" ? (
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="addr-landmark">
                    Nearest landmark (for Ghana riders)
                  </FieldLabel>
                  <TextInput
                    id="addr-landmark"
                    placeholder="e.g. Opposite Shell Filling Station"
                    value={addrForm.landmark}
                    error={addrErrors.landmark}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, landmark: e.target.value }))
                    }
                  />
                </div>
              ) : null}
            </div>
            <div className="flex gap-2.5">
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
          <p className="text-sm text-[#56627A]">
            No saved UK or Ghana addresses yet.
          </p>
        ) : (
          <div className="divide-y divide-[#EEF1F6]">
            {addresses.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0 text-sm"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[#0E1A33] truncate">
                      {a.label ?? "Saved Address"}
                    </p>
                    <span className="shrink-0 rounded-full bg-[#EEF2F8] px-2 py-0.5 font-data text-[10px] font-semibold uppercase text-[#0A2463]">
                      {a.country === "GH" ? "GH" : "UK"}
                    </span>
                  </div>
                  <p className="text-xs text-[#56627A]">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}, {a.city}
                    {a.postcode ? ` ${a.postcode}` : ""}
                  </p>
                  {a.digital_address ? (
                    <p className="font-data text-[11px] font-semibold text-[#0A2463]">
                      GPS: {a.digital_address}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(a.id)}
                  aria-label={`Remove ${a.label ?? a.line1}`}
                  className="inline-flex min-h-[34px] shrink-0 items-center rounded-[8px] border border-[#D8DCE6] bg-white px-2.5 text-xs text-[#9F2F2D] hover:bg-[#FDEBEC] cursor-pointer"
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
        className={`rounded-[12px] border bg-white p-6 space-y-5 ${
          isRecoveryMode
            ? "border-[#0A2463] ring-2 ring-[#0A2463]/15"
            : "border-[#E4E7EE]"
        }`}
      >
        <div className="border-b border-[#EEF1F6] pb-4">
          <h2 className="font-display text-lg text-[#0A2463]">
            Password &amp; security
          </h2>
          <p className="text-xs text-[#56627A]">
            Use a strong 8–128 character password to protect your account.
          </p>
        </div>

        {passwordNotice ? (
          <AlertPanel
            tone={passwordNotice.tone}
            title={
              passwordNotice.tone === "good"
                ? "Password updated"
                : "Password error"
            }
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
                if (pwErrors.newPassword)
                  setPwErrors((p) => ({ ...p, newPassword: undefined }));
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
      <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
        <div className="border-b border-[#EEF1F6] pb-4">
          <h2 className="font-display text-lg text-[#0A2463]">
            Notification channels
          </h2>
          <p className="text-xs text-[#56627A]">
            Control how you receive 1-tap tracking links and customs arrival alerts.
          </p>
        </div>

        {consentSaved ? (
          <AlertPanel tone="good" title="Preferences saved">
            {consentSaved}
          </AlertPanel>
        ) : null}

        <div className="divide-y divide-[#EEF1F6]">
          <ToggleSwitch
            id="consent-wa"
            label="WhatsApp shipment status alerts"
            description="Instant milestone messages with a 1-tap live tracking link."
            checked={serviceConsents.whatsapp}
            onChange={(next) =>
              void toggleConsent("whatsapp", "service_updates", next)
            }
          />
          <ToggleSwitch
            id="consent-sms"
            label="SMS shipment status alerts"
            description="Backup text updates when parcels arrive at Tema or go out for delivery."
            checked={serviceConsents.sms}
            onChange={(next) =>
              void toggleConsent("sms", "service_updates", next)
            }
          />
          <ToggleSwitch
            id="consent-email"
            label="Email shipment & invoice updates"
            description="Official booking confirmations, issued invoices, and payment receipts."
            checked={serviceConsents.email}
            onChange={(next) =>
              void toggleConsent("email", "service_updates", next)
            }
          />
          <ToggleSwitch
            id="consent-mkt-email"
            label="Email departure schedules & announcements"
            description="Optional monthly UK container loading dates and holiday cut-offs."
            checked={marketingConsents.email}
            onChange={(next) => void toggleConsent("email", "marketing", next)}
          />
        </div>
      </div>

      {/* 5. Privacy Rights, Legal Policies & Account Deletion */}
      <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 space-y-5">
        <div className="border-b border-[#EEF1F6] pb-4">
          <h2 className="font-display text-lg text-[#0A2463]">
            Data rights &amp; legal policies
          </h2>
          <p className="text-xs text-[#56627A]">
            UK GDPR &amp; Ghana Data Protection Act (Act 843) controls
          </p>
        </div>

        <p className="text-sm text-[#56627A]">
          You can request a copy of your personal data or request account deletion at any time. Review our{" "}
          <Link
            href="/privacy"
            className="font-semibold underline text-[#0A2463]"
          >
            Privacy Policy
          </Link>
          ,{" "}
          <Link
            href="/terms"
            className="font-semibold underline text-[#0A2463]"
          >
            Terms &amp; Conditions
          </Link>
          , and{" "}
          <Link
            href="/cookies"
            className="font-semibold underline text-[#0A2463]"
          >
            Cookie Policy
          </Link>{" "}
          for processor details (Supabase, Stripe, Paystack, Resend, WhatsApp Cloud API).
        </p>

        {privacyNotice ? (
          <AlertPanel
            tone={privacyNotice.tone}
            title={
              privacyNotice.tone === "good"
                ? "Request recorded"
                : "Request error"
            }
          >
            {privacyNotice.text}
          </AlertPanel>
        ) : null}

        {dataRequests.length > 0 ? (
          <div className="border-t border-[#EEF1F6] pt-4 space-y-2">
            <p className="text-xs font-semibold text-[#0E1A33]">
              Submitted privacy requests
            </p>
            {dataRequests.map((dr) => (
              <div
                key={dr.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium capitalize text-[#0A2463]">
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
          <div className="border-t border-[#F3D1D3] pt-4 space-y-3">
            <p className="text-sm font-semibold text-[#9F2F2D]">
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
        <div className="space-y-4">
          <div className="h-12 w-56 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
          <div className="h-56 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
        </div>
      }
    >
      <AccountSettingsInner />
    </React.Suspense>
  );
}
