"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";

function getAdminBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return createBrowserClient(url, anonKey);
}

export default function AdminMfaPage() {
  const router = useRouter();
  const [initializing, setInitializing] = React.useState(true);
  const [factorId, setFactorId] = React.useState<string | null>(null);
  const [qrCode, setQrCode] = React.useState<string | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const [codeError, setCodeError] = React.useState<string | undefined>(undefined);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    async function loadOrEnroll() {
      setInitializing(true);
      setError(null);
      try {
        const supabase = getAdminBrowserSupabase();
        const { data: factors, error: listErr } = await supabase.auth.mfa.listFactors();
        if (cancelled) return;
        if (listErr) {
          setError(listErr.message);
          setInitializing(false);
          return;
        }

        const verifiedTotp = factors?.totp?.find((f) => f.status === "verified");
        if (verifiedTotp) {
          setFactorId(verifiedTotp.id);
          setInitializing(false);
          return;
        }

        // Remove any stale unverified TOTP factor before enrolling cleanly
        const unverified = (factors?.all ?? []).filter(
          (f) => f.factor_type === "totp" && f.status !== "verified"
        );
        for (const f of unverified) {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }

        const { data: enrolled, error: enrollErr } = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "Happy Men Shipping Admin",
        });
        if (cancelled) return;
        if (enrollErr || !enrolled) {
          setError(enrollErr?.message ?? "Could not start 2FA enrollment.");
          setInitializing(false);
          return;
        }

        setFactorId(enrolled.id);
        setQrCode(enrolled.totp.qr_code);
        setSecret(enrolled.totp.secret);
        setInitializing(false);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load 2FA status.");
          setInitializing(false);
        }
      }
    }
    void loadOrEnroll();
    return () => {
      cancelled = true;
    };
  }, []);

  async function verifyTotp(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setCodeError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    if (!factorId) {
      setError("No authenticator factor is ready. Reload the page to try again.");
      return;
    }

    setCodeError(undefined);
    setLoading(true);
    setError(null);
    try {
      const supabase = getAdminBrowserSupabase();
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
      if (chErr || !challenge) {
        setError(chErr?.message ?? "MFA challenge failed.");
        setLoading(false);
        return;
      }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: cleaned,
      });
      if (verErr) {
        setError(verErr.message);
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verification failed.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF7F0] px-4 py-10">
      <div className="w-full max-w-[440px] rounded-[12px] bg-white p-8 border border-[#E4E7EE]">
        <h1 className="font-display text-2xl text-[#0A2463]">
          {qrCode ? "Set up two-factor authentication" : "Enter authenticator code"}
        </h1>
        <p className="mt-1.5 text-xs text-[#56627A]">
          Required for Super Admin, Operations Manager, and Finance accounts.
        </p>

        {error ? (
          <div className="mt-4">
            <AlertPanel tone="problem" title="Verification error">
              {error}
            </AlertPanel>
          </div>
        ) : null}

        {initializing ? (
          <div className="mt-6 h-40 animate-pulse rounded-[10px] bg-[#F2F4F8]" role="status" aria-label="Loading 2FA" />
        ) : (
          <>
            {qrCode ? (
              <div className="mt-5 space-y-3 border-b border-[#EEF1F6] pb-5">
                <p className="text-xs text-[#0E1A33]">
                  Scan this QR code with Google Authenticator, Authy, or 1Password, then enter the 6-digit code below.
                </p>
                <div className="flex justify-center rounded-[10px] border border-[#E4E7EE] bg-white p-3">
                  <img
                    src={qrCode}
                    alt="Authenticator QR code"
                    width={192}
                    height={192}
                    className="h-48 w-48"
                  />
                </div>
                {secret ? (
                  <p className="text-center text-[11px] text-[#56627A]">
                    Manual key:{" "}
                    <code className="font-data font-semibold text-[#0A2463] select-all">
                      {secret}
                    </code>
                  </p>
                ) : null}
              </div>
            ) : null}

            <form noValidate onSubmit={verifyTotp} className="mt-5 space-y-4">
              <div>
                <FieldLabel htmlFor="totp-code" required>
                  6-digit authenticator code
                </FieldLabel>
                <TextInput
                  id="totp-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  error={codeError}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (codeError) setCodeError(undefined);
                  }}
                  className="font-data text-center text-xl tracking-widest"
                  required
                />
              </div>
              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                {qrCode ? "Enable 2FA & continue" : "Verify & continue"}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
