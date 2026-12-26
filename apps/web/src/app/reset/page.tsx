"use client";

import * as React from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { z } from "zod";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

const ResetEmailSchema = z.string().trim().email("Enter a valid email address").max(254);

export default function ResetPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | undefined>(undefined);
  const [sent, setSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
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

  function validateEmail() {
    const res = ResetEmailSchema.safeParse(email);
    setEmailError(res.success ? undefined : res.error.issues[0]?.message);
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (offline) {
      setError("You are offline. Reconnect to request a password reset email.");
      return;
    }

    const parsed = ResetEmailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message ?? "Enter a valid email address");
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setEmailError(undefined);
    try {
      const supabase = createBrowserSupabase();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        "/account/settings?mode=recovery"
      )}`;
      const { error: err } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: callbackUrl,
      });
      setLoading(false);
      if (err) {
        setError(err.message);
        return;
      }
      setSent(true);
    } catch {
      setLoading(false);
      setError("Unable to send reset email right now. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-[460px] px-4 py-14">
      <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
        Account Recovery
      </p>
      <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Reset password</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        Enter the email linked to your account. We will send a single-use link that takes you directly to set a new password.
      </p>

      {offline ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-[8px] border border-[#C9A24B] bg-white px-4 py-3 text-xs text-[#0E1A33]">
          <WifiOff className="h-4 w-4 shrink-0 text-[#B3141F]" aria-hidden="true" />
          <span>Offline — reconnect to send recovery instructions.</span>
        </div>
      ) : null}

      {sent ? (
        <div className="mt-6 space-y-4">
          <AlertPanel tone="good" title="Reset link sent">
            Check <strong className="font-semibold">{email.trim()}</strong> for your single-use password reset link. Opening it will bring you straight to your password update form.
          </AlertPanel>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[#D8DCE6] bg-white px-4 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={handleReset}
          className="mt-6 rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4 shadow-[0_14px_34px_-22px_rgba(6,21,56,0.22)]"
        >
          {error ? (
            <AlertPanel tone="problem" title="Reset failed">
              {error}
            </AlertPanel>
          ) : null}
          <div>
            <FieldLabel htmlFor="reset-email" required>
              Email address
            </FieldLabel>
            <TextInput
              id="reset-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              error={emailError}
              onBlur={validateEmail}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
                if (error) setError(null);
              }}
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full" loading={loading} disabled={offline}>
            Send reset link
          </Button>
          <Link href="/login" className="block text-center text-xs font-semibold underline text-[#0A2463]">
            Back to sign in
          </Link>
        </form>
      )}
    </div>
  );
}
