"use client";

import * as React from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { OptionalPhoneSchema, PasswordSchema } from "@hms/types";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (offline) {
      setError("You are offline. Reconnect to create your account.");
      return;
    }

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    const pwCheck = PasswordSchema.safeParse(password);
    if (!pwCheck.success) {
      setError(pwCheck.error.issues[0]?.message ?? "Enter a valid password (8â€“128 characters).");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const phoneCheck = OptionalPhoneSchema.safeParse(phone);
    if (!phoneCheck.success) {
      setError(phoneCheck.error.issues[0]?.message ?? "Enter a valid UK (+44) or Ghana (+233) phone number.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/account/shipments")}`;
      const { error: err } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phoneCheck.data ?? null,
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
          <span>Offline â€” reconnect to register.</span>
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
              onChange={(e) => {
                setFullName(e.target.value);
                if (error) setError(null);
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              required
            />
          </div>

          <div>
            <FieldLabel htmlFor="phone">UK or Ghana phone (optional)</FieldLabel>
            <TextInput
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+44 7414 463551 or +233 55 612 1881"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div>
            <FieldLabel htmlFor="password" required>
              Password (8â€“128 characters)
            </FieldLabel>
            <TextInput
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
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
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError(null);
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

