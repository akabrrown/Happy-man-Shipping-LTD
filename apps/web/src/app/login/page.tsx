"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { z } from "zod";
import { PasswordSchema } from "@hms/types";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { sanitizeRedirectPath } from "@/lib/safe-url";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  missing_code: "That sign-in link was incomplete. Request a fresh link or sign in with your password.",
  expired_link: "That sign-in or verification link has expired. Request a fresh link below.",
  auth_callback_failed: "We could not complete sign-in from that link. Try again below.",
};

const EmailFieldSchema = z.string().trim().email("Enter a valid email address");
const LoginFormSchema = z.object({
  email: EmailFieldSchema,
  password: PasswordSchema,
});

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/account/shipments");
  const urlError = searchParams.get("error");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{ email?: string; password?: string }>({});
  const [error, setError] = React.useState<string | null>(
    urlError ? (AUTH_ERROR_MESSAGES[urlError] ?? "Sign-in could not be completed.") : null
  );
  const [magicSent, setMagicSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [magicLoading, setMagicLoading] = React.useState(false);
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

  function validateField(field: "email" | "password") {
    if (field === "email") {
      const res = EmailFieldSchema.safeParse(email);
      setFieldErrors((prev) => ({
        ...prev,
        email: res.success ? undefined : res.error.issues[0]?.message,
      }));
    } else {
      const res = PasswordSchema.safeParse(password);
      setFieldErrors((prev) => ({
        ...prev,
        password: res.success ? undefined : res.error.issues[0]?.message,
      }));
    }
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (offline) {
      setError("You are offline. Reconnect to the internet to sign in.");
      return;
    }

    const parsed = LoginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0],
        password: flat.password?.[0],
      });
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const supabase = createBrowserSupabase();
      const { error: err } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Unable to reach the authentication service. Check your connection and try again.");
      setLoading(false);
    }
  }

  async function handleMagicLink() {
    const emailRes = EmailFieldSchema.safeParse(email);
    if (!emailRes.success) {
      setFieldErrors((prev) => ({
        ...prev,
        email: emailRes.error.issues[0]?.message ?? "Enter a valid email address",
      }));
      setError(null);
      return;
    }
    if (offline) {
      setError("You are offline. Reconnect to request an email sign-in link.");
      return;
    }
    setMagicLoading(true);
    setError(null);
    setMagicSent(false);
    try {
      const supabase = createBrowserSupabase();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: err } = await supabase.auth.signInWithOtp({
        email: emailRes.data,
        options: { emailRedirectTo: callbackUrl },
      });
      setMagicLoading(false);
      if (err) {
        setError(err.message);
        return;
      }
      setMagicSent(true);
    } catch {
      setMagicLoading(false);
      setError("Unable to send sign-in link right now. Try again shortly.");
    }
  }

  return (
    <div className="mx-auto max-w-[460px] px-4 py-14">
      <p className="font-condensed text-xs tracking-wider uppercase text-[#56627A]">
        Customer Portal
      </p>
      <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Sign in</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        Track UK-to-Ghana shipments, accept quotes, download invoices, and manage saved Ghana recipients.
      </p>

      {offline ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-[8px] border border-[#C9A24B] bg-white px-4 py-3 text-xs text-[#0E1A33]">
          <WifiOff className="h-4 w-4 shrink-0 text-[#B3141F]" aria-hidden="true" />
          <span>Offline — reconnect to sign in to your account.</span>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Sign-in issue">
            {error}
          </AlertPanel>
        </div>
      ) : null}

      {magicSent ? (
        <div className="mt-4">
          <AlertPanel tone="good" title="Check your inbox">
            We sent a one-click sign-in link to <strong className="font-semibold">{email.trim()}</strong>.
          </AlertPanel>
        </div>
      ) : null}

      <form
        noValidate
        onSubmit={handlePasswordLogin}
        className="mt-6 rounded-[12px] border border-[#D8DCE6] bg-white p-6 space-y-4 shadow-[0_14px_34px_-22px_rgba(6,21,56,0.22)]"
      >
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
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              if (error) setError(null);
            }}
            required
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="password" required>
              Password
            </FieldLabel>
            <Link href="/reset" className="text-xs font-medium underline text-[#0A2463] hover:text-[#B3141F]">
              Forgot password?
            </Link>
          </div>
          <TextInput
            id="password"
            type="password"
            autoComplete="current-password"
            minLength={8}
            maxLength={128}
            value={password}
            error={fieldErrors.password}
            onBlur={() => validateField("password")}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
              if (error) setError(null);
            }}
            required
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={loading}
          disabled={offline || magicLoading}
        >
          Sign in
        </Button>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          loading={magicLoading}
          onClick={handleMagicLink}
          disabled={loading || offline}
        >
          Email me a one-click sign-in link
        </Button>

        <div className="border-t border-[#EEF2F8] pt-3 text-center text-xs text-[#56627A]">
          New to Happy Men Shipping?{" "}
          <Link href="/register" className="font-semibold underline text-[#0A2463] hover:text-[#B3141F]">
            Create an account
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[460px] px-4 py-14 space-y-4">
          <div className="h-9 w-36 animate-pulse rounded-[8px] bg-[#0A2463]/10" />
          <div className="h-72 animate-pulse rounded-[12px] border border-[#D8DCE6] bg-white" />
        </div>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
