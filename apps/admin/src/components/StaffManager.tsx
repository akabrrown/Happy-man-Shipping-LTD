"use client";

import * as React from "react";
import { Plus, Shield, UserCheck, UserX } from "lucide-react";
import type { AppRole } from "@hms/types";
import { AlertPanel, Button, FieldLabel, SelectInput, TextInput } from "@hms/ui";

export interface StaffRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  staff_roles: Array<{ role: AppRole; branch_id: string | null }>;
}

export interface BranchOption {
  id: string;
  code: string;
  name: string;
}

const ALL_ROLES: Array<{ id: AppRole; label: string; desc: string }> = [
  { id: "super_admin", label: "Super Admin", desc: "Full system & staff control" },
  { id: "ops_manager", label: "Operations Manager", desc: "Approvals, SPN & oversight" },
  { id: "uk_warehouse", label: "UK Warehouse", desc: "Intake, weighing & labels" },
  { id: "gh_warehouse", label: "Ghana Warehouse", desc: "Customs, bays & dispatch" },
  { id: "rider", label: "Ghana Rider", desc: "Final-mile delivery app" },
  { id: "finance", label: "Finance", desc: "Invoices, payments & refunds" },
  { id: "support", label: "Support", desc: "Quotes, bookings & tickets" },
];

export function StaffManager({
  initialStaff,
  branches,
  currentUserId,
}: {
  initialStaff: StaffRow[];
  branches: BranchOption[];
  currentUserId: string;
}) {
  const [staff, setStaff] = React.useState<StaffRow[]>(initialStaff);
  const [showCreate, setShowCreate] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [selectedRoles, setSelectedRoles] = React.useState<AppRole[]>(["uk_warehouse"]);
  const [branchId, setBranchId] = React.useState<string>("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ tone: "good" | "problem"; text: string } | null>(
    null
  );

  function toggleRole(role: AppRole) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string | undefined> = {};
    if (fullName.trim().length < 2) errs.fullName = "Enter full name";
    if (!email.includes("@")) errs.email = "Enter a valid email address";
    if (password.length < 8) errs.password = "Password must be at least 8 characters";
    if (selectedRoles.length === 0) errs.roles = "Select at least one role";
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          roles: selectedRoles,
          branchId: branchId || null,
        }),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not create staff user." });
        return;
      }
      setStaff((prev) => [data.staff, ...prev]);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setSelectedRoles(["uk_warehouse"]);
      setBranchId("");
      setShowCreate(false);
      setNotice({
        tone: "good",
        text: `Staff account created for ${data.staff.full_name}. They can sign in immediately.`,
      });
    } catch {
      setSaving(false);
      setNotice({ tone: "problem", text: "Network error creating staff member." });
    }
  }

  async function handleToggleActive(row: StaffRow) {
    setBusyId(row.id);
    setNotice(null);
    try {
      const nextActive = !row.active;
      const res = await fetch("/api/v1/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: row.id, active: nextActive }),
      });
      const data = await res.json();
      setBusyId(null);
      if (!res.ok) {
        setNotice({ tone: "problem", text: data.error?.message ?? "Could not update status." });
        return;
      }
      setStaff((prev) =>
        prev.map((u) => (u.id === row.id ? { ...u, active: nextActive } : u))
      );
      setNotice({
        tone: "good",
        text: `${row.full_name} is now ${nextActive ? "active" : "disabled"}.`,
      });
    } catch {
      setBusyId(null);
      setNotice({ tone: "problem", text: "Network error updating staff status." });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EE] pb-5">
        <div>
          <h1 className="font-display text-3xl tracking-[-0.02em] text-[#0A2463]">
            Staff users &amp; roles
          </h1>
          <p className="mt-1 text-sm text-[#56627A]">
            Create staff accounts, assign one or more operational roles, and control access.
          </p>
        </div>
        {!showCreate ? (
          <Button type="button" variant="primary" onClick={() => setShowCreate(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add staff member
          </Button>
        ) : null}
      </header>

      {notice ? (
        <AlertPanel tone={notice.tone} title={notice.tone === "good" ? "Updated" : "Action failed"}>
          {notice.text}
        </AlertPanel>
      ) : null}

      {showCreate ? (
        <form
          noValidate
          onSubmit={handleCreate}
          className="rounded-[12px] border border-[#0A2463]/25 bg-white p-6 space-y-5"
        >
          <div className="border-b border-[#EEF1F6] pb-3.5">
            <h2 className="font-display text-lg text-[#0A2463]">New staff member</h2>
            <p className="text-xs text-[#56627A]">
              Account is created immediately in Supabase Auth with the assigned operational roles.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-name" required>Full name</FieldLabel>
              <TextInput
                id="st-name"
                value={fullName}
                error={fieldErrors.fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="st-email" required>Work email</FieldLabel>
              <TextInput
                id="st-email"
                type="email"
                value={email}
                error={fieldErrors.email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="st-phone">Phone (UK or Ghana)</FieldLabel>
              <TextInput
                id="st-phone"
                type="tel"
                placeholder="+44 / +233"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="st-pw" required>Temporary password (min 8 chars)</FieldLabel>
              <TextInput
                id="st-pw"
                type="password"
                value={password}
                error={fieldErrors.password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="st-branch">Branch scope (optional)</FieldLabel>
              <SelectInput
                id="st-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
              >
                <option value="">All branches (UK &amp; Ghana)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code.toUpperCase()})
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0E1A33]">
              Assign roles <span className="text-[#B3141F]">*</span>
            </p>
            {fieldErrors.roles ? (
              <p className="text-xs text-[#A32D2D]">{fieldErrors.roles}</p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-3">
              {ALL_ROLES.map((r) => {
                const checked = selectedRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRole(r.id)}
                    className={`rounded-[8px] border p-3 text-left transition-colors cursor-pointer ${
                      checked
                        ? "border-[#0A2463] bg-[#EEF2F8]"
                        : "border-[#E4E7EE] bg-white hover:border-[#0A2463]/40"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#0A2463]">{r.label}</p>
                    <p className="text-[11px] text-[#56627A] mt-0.5">{r.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[#EEF1F6] pt-4">
            <Button type="submit" variant="primary" loading={saving}>
              Create staff account
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="rounded-[12px] border border-[#E4E7EE] bg-white divide-y divide-[#EEF1F6]">
        {staff.length === 0 ? (
          <div className="p-6 text-sm text-[#56627A]">No staff accounts found.</div>
        ) : (
          staff.map((u) => {
            const roles = (u.staff_roles ?? []).map((r) => r.role);
            const isSelf = u.id === currentUserId;
            return (
              <div
                key={u.id}
                className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-[#0E1A33]">{u.full_name}</p>
                    {isSelf ? (
                      <span className="rounded-full bg-[#EEF2F8] px-2 py-0.5 text-[10px] font-semibold text-[#0A2463]">
                        You
                      </span>
                    ) : null}
                    {!u.active ? (
                      <span className="rounded-full bg-[#FDEBEC] px-2 py-0.5 text-[10px] font-semibold text-[#9F2F2D]">
                        Disabled
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#56627A]">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F8] px-2.5 py-0.5 text-[11px] font-medium text-[#0A2463]"
                      >
                        <Shield className="h-3 w-3" aria-hidden="true" />
                        <span>{r}</span>
                      </span>
                    ))}
                  </div>
                  {!isSelf ? (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void handleToggleActive(u)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        u.active
                          ? "border-[#E4E7EE] text-[#9F2F2D] hover:bg-[#FDEBEC]"
                          : "border-[#E4E7EE] text-[#1E6B3A] hover:bg-[#EDF3EC]"
                      }`}
                    >
                      {u.active ? (
                        <>
                          <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Disable</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Enable</span>
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
