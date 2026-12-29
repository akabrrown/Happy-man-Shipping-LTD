"use client";

import * as React from "react";
import Link from "next/link";
import {
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { SavedRecipientSchema } from "@hms/types";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";

interface RecipientRecord {
  id: string;
  full_name: string;
  phone: string;
  whatsapp: string | null;
  address_line: string;
  city: string;
  region: string | null;
  landmark: string | null;
  digital_address: string | null;
}

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  whatsapp: "",
  addressLine: "",
  city: "",
  region: "",
  landmark: "",
  digitalAddress: "",
};

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "GH"
  );
}

export default function AccountRecipientsPage() {
  const [recipients, setRecipients] = React.useState<RecipientRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [editingId, setEditingId] = React.useState<string | "new" | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string | undefined>
  >({});
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "good" | "problem";
    text: string;
  } | null>(null);

  const loadRecipients = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/v1/account/recipients");
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error?.message ?? "Could not load saved recipients.");
        setLoading(false);
        return;
      }
      setRecipients(data.recipients ?? []);
      setLoading(false);
    } catch {
      setLoadError("Network error loading saved Ghana recipients.");
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadRecipients();
  }, [loadRecipients]);

  function openNewForm() {
    setEditingId("new");
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFeedback(null);
  }

  function openEditForm(rec: RecipientRecord) {
    setEditingId(rec.id);
    setForm({
      fullName: rec.full_name,
      phone: rec.phone,
      whatsapp: rec.whatsapp ?? "",
      addressLine: rec.address_line,
      city: rec.city,
      region: rec.region ?? "",
      landmark: rec.landmark ?? "",
      digitalAddress: rec.digital_address ?? "",
    });
    setFieldErrors({});
    setFeedback(null);
  }

  function validateRecipientField(field: keyof typeof EMPTY_FORM) {
    const parsed = SavedRecipientSchema.safeParse(form);
    if (parsed.success) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }
    const flat = parsed.error.flatten().fieldErrors as Record<
      string,
      string[] | undefined
    >;
    setFieldErrors((prev) => ({ ...prev, [field]: flat[field]?.[0] }));
  }

  function updateField(field: keyof typeof EMPTY_FORM, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    if (fieldErrors[field])
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const parsed = SavedRecipientSchema.safeParse(form);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<
        string,
        string[] | undefined
      >;
      const next: Record<string, string | undefined> = {};
      for (const k of Object.keys(flat)) next[k] = flat[k]?.[0];
      setFieldErrors(next);
      return;
    }

    setSaving(true);
    setFeedback(null);
    setFieldErrors({});
    try {
      const isNew = editingId === "new";
      const url = isNew
        ? "/api/v1/account/recipients"
        : `/api/v1/account/recipients/${encodeURIComponent(editingId!)}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) {
        if (data.error?.fields) {
          const next: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(
            data.error.fields as Record<string, string[]>
          )) {
            next[k] = v?.[0];
          }
          setFieldErrors(next);
        }
        setFeedback({
          tone: "problem",
          text:
            data.error?.message ?? "Check the recipient fields and try again.",
        });
        return;
      }
      if (isNew) {
        setRecipients((prev) => [data.recipient, ...prev]);
        setFeedback({
          tone: "good",
          text: "Ghana recipient saved to your address book.",
        });
      } else {
        setRecipients((prev) =>
          prev.map((r) => (r.id === data.recipient.id ? data.recipient : r))
        );
        setFeedback({ tone: "good", text: "Recipient details updated." });
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch {
      setSaving(false);
      setFeedback({ tone: "problem", text: "Network error saving recipient." });
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/v1/account/recipients/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      const data = await res.json();
      setDeletingId(null);
      if (!res.ok) {
        setFeedback({
          tone: "problem",
          text: data.error?.message ?? "Could not delete recipient.",
        });
        return;
      }
      setRecipients((prev) => prev.filter((r) => r.id !== id));
      setFeedback({ tone: "good", text: "Recipient removed." });
    } catch {
      setDeletingId(null);
      setFeedback({
        tone: "problem",
        text: "Network error deleting recipient.",
      });
    }
  }

  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E4E7EE] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Ghana recipients
          </h1>
          <p className="text-sm text-[#56627A]">
            Save family, household, or business delivery contacts with GhanaPostGPS codes and landmarks.
          </p>
        </div>
        {editingId !== "new" ? (
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#0A2463] px-4 text-xs font-semibold text-white hover:bg-[#061538] active:scale-[0.98] transition-[background-color,transform] cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add recipient</span>
          </button>
        ) : null}
      </header>

      {feedback ? (
        <AlertPanel
          tone={feedback.tone}
          title={feedback.tone === "good" ? "Saved" : "Could not complete"}
        >
          {feedback.text}
        </AlertPanel>
      ) : null}

      {editingId ? (
        <form
          noValidate
          onSubmit={handleSave}
          className="rounded-[12px] border border-[#0A2463]/30 bg-white p-6 space-y-5"
        >
          <div className="border-b border-[#EEF1F6] pb-4">
            <h2 className="font-display text-lg text-[#0A2463]">
              {editingId === "new"
                ? "New Ghana recipient"
                : "Edit Ghana recipient"}
            </h2>
            <p className="text-xs text-[#56627A]">
              Include a landmark and GhanaPostGPS code so our Nsawam and regional riders locate the address quickly.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="rec-name" required>
                Full name
              </FieldLabel>
              <TextInput
                id="rec-name"
                value={form.fullName}
                error={fieldErrors.fullName}
                onBlur={() => validateRecipientField("fullName")}
                onChange={(e) => updateField("fullName", e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="rec-phone" required>
                Ghana phone (+233 or 0…)
              </FieldLabel>
              <TextInput
                id="rec-phone"
                type="tel"
                placeholder="+233 55 612 1881"
                value={form.phone}
                error={fieldErrors.phone}
                onBlur={() => validateRecipientField("phone")}
                onChange={(e) => updateField("phone", e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="rec-wa">
                WhatsApp number (if different)
              </FieldLabel>
              <TextInput
                id="rec-wa"
                type="tel"
                placeholder="Defaults to phone above"
                value={form.whatsapp}
                error={fieldErrors.whatsapp}
                onBlur={() => validateRecipientField("whatsapp")}
                onChange={(e) => updateField("whatsapp", e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="rec-city" required>
                City / Town
              </FieldLabel>
              <TextInput
                id="rec-city"
                placeholder="e.g. Accra, Kumasi, Tema, Takoradi"
                value={form.city}
                error={fieldErrors.city}
                onBlur={() => validateRecipientField("city")}
                onChange={(e) => updateField("city", e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="rec-addr" required>
                Street / House description
              </FieldLabel>
              <TextInput
                id="rec-addr"
                placeholder="House number, street name, community"
                value={form.addressLine}
                error={fieldErrors.addressLine}
                onBlur={() => validateRecipientField("addressLine")}
                onChange={(e) => updateField("addressLine", e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="rec-region">Region</FieldLabel>
              <TextInput
                id="rec-region"
                placeholder="e.g. Greater Accra, Ashanti, Eastern"
                value={form.region}
                error={fieldErrors.region}
                onChange={(e) => updateField("region", e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="rec-gps">
                GhanaPostGPS digital address
              </FieldLabel>
              <TextInput
                id="rec-gps"
                placeholder="e.g. GA-184-9021"
                value={form.digitalAddress}
                error={fieldErrors.digitalAddress}
                onChange={(e) => updateField("digitalAddress", e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="rec-landmark">
                Nearest landmark (helps our Ghana riders)
              </FieldLabel>
              <TextInput
                id="rec-landmark"
                placeholder="e.g. Opposite Total Filling Station"
                value={form.landmark}
                error={fieldErrors.landmark}
                onChange={(e) => updateField("landmark", e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EEF1F6]">
            <Button type="submit" variant="primary" loading={saving}>
              {editingId === "new" ? "Save recipient" : "Update recipient"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setEditingId(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {loading ? (
        <div
          className="grid gap-4 sm:grid-cols-2"
          role="status"
          aria-label="Loading saved recipients"
        >
          <div className="h-40 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
          <div className="h-40 animate-pulse rounded-[12px] border border-[#E4E7EE] bg-white" />
        </div>
      ) : loadError ? (
        <div className="space-y-3">
          <AlertPanel tone="problem" title="Could not load recipients">
            {loadError}
          </AlertPanel>
          <Button type="button" variant="outline" onClick={loadRecipients}>
            Retry
          </Button>
        </div>
      ) : recipients.length === 0 ? (
        <div className="rounded-[12px] border border-[#E4E7EE] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 max-w-[480px]">
            <h2 className="font-display text-xl text-[#0A2463]">
              No saved Ghana recipients yet
            </h2>
            <p className="text-sm text-[#56627A]">
              Add your family, household, or business delivery contacts once and select them in one tap during booking.
            </p>
          </div>
          {editingId !== "new" ? (
            <Button type="button" variant="primary" onClick={openNewForm}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add recipient
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {recipients.map((rec) => (
            <article
              key={rec.id}
              className="flex flex-col justify-between rounded-[12px] border border-[#E4E7EE] bg-white p-5 space-y-4 hover:border-[#0A2463]/35 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2F8] font-display text-xs font-semibold text-[#0A2463]">
                      {getInitials(rec.full_name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0E1A33] truncate">
                        {rec.full_name}
                      </h3>
                      <p className="text-xs text-[#56627A] truncate">
                        {rec.city}
                        {rec.region ? `, ${rec.region}` : ""}
                      </p>
                    </div>
                  </div>
                  {rec.digital_address ? (
                    <span className="shrink-0 rounded-full bg-[#EEF2F8] px-2.5 py-0.5 font-data text-[11px] font-semibold text-[#0A2463]">
                      {rec.digital_address}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4A5568]">
                  <span className="inline-flex items-center gap-1.5 font-data">
                    <Phone className="h-3.5 w-3.5 text-[#7A869A]" aria-hidden="true" />
                    <span>{rec.phone}</span>
                  </span>
                  {rec.whatsapp && rec.whatsapp !== rec.phone ? (
                    <span className="inline-flex items-center gap-1.5 font-data text-[#1E6B3A]">
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{rec.whatsapp}</span>
                    </span>
                  ) : null}
                </div>

                <p className="flex items-start gap-1.5 text-xs text-[#56627A]">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A869A]"
                    aria-hidden="true"
                  />
                  <span>
                    {rec.address_line}, {rec.city}
                    {rec.region ? `, ${rec.region}` : ""}
                  </span>
                </p>

                {rec.landmark ? (
                  <p className="text-xs text-[#4A5568]">
                    <strong className="font-semibold text-[#0E1A33]">Landmark: </strong>
                    {rec.landmark}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF1F6] pt-3.5">
                <Link
                  href={`/book?recipientId=${encodeURIComponent(rec.id)}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#0A2463] px-3 text-xs font-semibold text-white hover:bg-[#061538] transition-colors"
                >
                  <Send className="h-3 w-3" aria-hidden="true" />
                  <span>Ship to recipient</span>
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(rec)}
                    aria-label={`Edit ${rec.full_name}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[#D8DCE6] px-2.5 text-xs font-semibold text-[#0A2463] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === rec.id}
                    onClick={() => handleDelete(rec.id)}
                    aria-label={`Remove ${rec.full_name}`}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-[8px] border border-[#D8DCE6] px-2.5 text-xs text-[#9F2F2D] hover:bg-[#FDEBEC] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
