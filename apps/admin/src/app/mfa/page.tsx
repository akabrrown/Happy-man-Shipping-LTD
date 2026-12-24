"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";

export default function AdminMfaPage() {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function verifyTotp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totp = factors?.totp?.[0];
    if (!totp) {
      setError("No TOTP authenticator enrolled. Contact Super Admin to enrol 2FA.");
      setLoading(false);
      return;
    }
    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
    if (chErr || !challenge) {
      setError(chErr?.message ?? "MFA challenge failed");
      setLoading(false);
      return;
    }
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId: totp.id,
      challengeId: challenge.id,
      code: code.trim(),
    });
    if (verErr) {
      setError(verErr.message);
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#061538] px-4">
      <div className="w-full max-w-[400px] rounded-[8px] bg-white p-8 border border-[#D8DCE6]">
        <p className="font-condensed text-xs text-[#C9A24B]">TWO-FACTOR AUTHENTICATION</p>
        <h1 className="mt-1 font-display text-2xl text-[#0A2463]">Enter authenticator code</h1>
        <p className="mt-2 text-xs text-[#56627A]">
          Required for Super Admin, Operations Manager, and Finance accounts.
        </p>

        {error ? (
          <div className="mt-4">
            <AlertPanel tone="problem" title="Verification failed">{error}</AlertPanel>
          </div>
        ) : null}

        <form onSubmit={verifyTotp} className="mt-5 space-y-4">
          <div>
            <FieldLabel htmlFor="totp-code" required>6-digit code</FieldLabel>
            <TextInput
              id="totp-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="font-data text-center text-xl tracking-widest"
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            Verify &amp; continue
          </Button>
        </form>
      </div>
    </div>
  );
}
