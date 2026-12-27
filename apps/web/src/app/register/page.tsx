"use client";

import * as React from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { z } from "zod";
import {
  OptionalSignupPhoneSchema,
  PasswordSchema,
  normalizeUkGhPhone,
  type UkGhCountryCode,
} from "@hms/types";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

const RegisterFormSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name (at least 2 characters)").max(120),
    email: z.string().trim().email("Enter a valid email address").max(254),
    phone: OptionalSignupPhoneSchema,
    password: PasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type RegisterField = "fullName" | "email" | "phone" | "password" | "confirmPassword";

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phoneCountry, setPhoneCountry] = React.useState<UkGhCountryCode>("+44");
  const [phoneLocal, setPhoneLocal] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Partial<Record<RegisterField, string>>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [offline, setOffline] = React.useState(false);

  React.useEffect(() => {
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  function getNormalizedPhone() {
    return normalizeUkGhPhone(phoneCountry, phoneLocal);
  }

  function handlePhoneLocalChange(raw: string) {
    const trimmed = raw.trimStart();
    if (trimmed.startsWith("+44")) {
      setPhoneCountry("+44");
      setPhoneLocal(trimmed.slice(3).trimStart());
    } else if (trimmed.startsWith("+233")) {
      setPhoneCountry("+233");
      setPhoneLocal(trimmed.slice(4).trimStart());
    } else {
      setPhoneLocal(raw);
    }
    clearFieldError("phone");
  }

  function validateField(field: RegisterField) {
    const parsed = RegisterFormSchema.safeParse({
      fullName,
      email,
      phone: getNormalizedPhone(),
      password,
      confirmPassword,
    });
    if (parsed.success) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      return;
    }
    const flat = parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({ ...prev, [field]: flat[field]?.[0] }));
  }

  function clearFieldError(field: RegisterField) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (error) setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (offline) {
      setError("You are offline. Reconnect to create your account.");
      return;
    }

    const parsed = RegisterFormSchema.safeParse({
      fullName,
      email,
      phone: getNormalizedPhone(),
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        fullName: flat.fullName?.[0],
        email: flat.email?.[0],
        phone: flat.phone?.[0],
        password: flat.password?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      });
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const supabase = createBrowserSupabase();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/account/shipments")}`;
      const { error: err } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
            phone: parsed.data.phone ?? null,
            kind: "customer",
          },
          emailRedirectTo: callbackUrl,
        },
      });
      setLoading(false);
      if (err) {
        setError(err.message);
        return;
      }
      setDone(true);
    } catch {
      setLoading(false);
      setError("Unable to reach the registration service right now. Try again shortly.");
    }
  }

  return (
    <div className="mx-auto max-w-[480px] px-4 py-14">
      <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
        Customer Portal
      </p>
      <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Create account</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        Any guest quotes or bookings made with the same email address are linked automatically once verified.
      </p>

      {offline ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-[8px] border border-[#C9A24B] bg-white px-4 py-3 text-xs text-[#0E1A33]">
          <WifiOff className="h-4 w-4 shrink-0 text-[#B3141F]" aria-hidden="true" />
          <span>Offline — reconnect to register.</span>
        </div>
      ) : null}

      {done ? (
        <div className="mt-6 space-y-4">
          <AlertPanel tone="good" title="Verify your email">
            We sent a verification link to <strong className="font-semibold">{email.trim()}</strong>. Confirm it to enter your portal and automatically claim any guest quotes or bookings under that email.
          </AlertPanel>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[#D8DCE6] bg-white px-4 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            Return to sign in
          </Link>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="mt-6 rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4 shadow-[0_14px_34px_-22px_rgba(6,21,56,0.22)]"
        >
          {error ? (
            <AlertPanel tone="problem" title="Registration issue">
              {error}
            </AlertPanel>
          ) : null}

          <div>
            <FieldLabel htmlFor="fullName" required>
              Full name
            </FieldLabel>
            <TextInput
              id="fullName"
              autoComplete="name"
              minLength={2}
              maxLength={120}
              value={fullName}
              error={fieldErrors.fullName}
              onBlur={() => validateField("fullName")}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError("fullName");
              }}
              required
            />
          </div>

          <div>
            <FieldLabel htmlFor="email" required>
              Email address
            </FieldLabel>
            <TextInput
              id="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              error={fieldErrors.email}
              onBlur={() => validateField("email")}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              required
            />
          </div>

          <div>
            <FieldLabel
              htmlFor="phone"
              hint="Optional — UK (+44) or Ghana (+233) numbers only"
            >
              UK or Ghana phone
            </FieldLabel>
            <div className="flex items-start gap-2">
              <div className="shrink-0">
                <label htmlFor="phoneCountry" className="sr-only">
                  Country code
                </label>
                <select
                  id="phoneCountry"
                  aria-label="Country code (UK or Ghana only)"
                  value={phoneCountry}
                  onChange={(e) => {
                    setPhoneCountry(e.target.value as UkGhCountryCode);
                    clearFieldError("phone");
                  }}
                  className="min-h-[44px] rounded-[6px] border border-[#D8DCE6] bg-white px-2.5 py-2 text-sm font-semibold text-[#0A2463] focus:border-[#0A2463]"
                >
                  <option value="+44">UK (+44)</option>
                  <option value="+233">GH (+233)</option>
                </select>
              </div>
              <div className="min-w-0 flex-1">
                <TextInput
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  maxLength={16}
                  placeholder={phoneCountry === "+44" ? "7414 463551" : "55 612 1881"}
                  value={phoneLocal}
                  error={fieldErrors.phone}
                  onBlur={() => validateField("phone")}
                  onChange={(e) => handlePhoneLocalChange(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="password" required hint="Minimum 8 characters">
              Password (8–128 characters)
            </FieldLabel>
            <TextInput
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              error={fieldErrors.password}
              onBlur={() => validateField("password")}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError("password");
              }}
              required
            />
          </div>

          <div>
            <FieldLabel htmlFor="confirmPassword" required>
              Confirm password
            </FieldLabel>
            <TextInput
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              onBlur={() => validateField("confirmPassword")}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearFieldError("confirmPassword");
              }}
              required
            />
          </div>

          <p className="text-xs leading-relaxed text-[#56627A]">
            By creating an account, you agree to our{" "}
            <Link href="/terms" className="underline text-[#0A2463] hover:text-[#B3141F]">
              Terms &amp; Conditions
            </Link>{" "}
            and acknowledge our{" "}
            <Link href="/privacy" className="underline text-[#0A2463] hover:text-[#B3141F]">
              Privacy Policy
            </Link>
            .
          </p>

          <Button type="submit" variant="primary" className="w-full" loading={loading} disabled={offline}>
            Create account
          </Button>

          <p className="border-t border-[#EEF2F8] pt-3 text-center text-xs text-[#56627A]">
            Already registered?{" "}
            <Link href="/login" className="font-semibold underline text-[#0A2463] hover:text-[#B3141F]">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
