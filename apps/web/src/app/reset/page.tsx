"use client";

import * as React from "react";
import Link from "next/link";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function ResetPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account/settings`,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="mx-auto max-w-[440px] px-4 py-14">
      <h1 className="font-display text-3xl text-[#0A2463]">Reset password</h1>
      {sent ? (
        <div className="mt-6">
          <AlertPanel tone="good" title="Reset link sent">
            Check {email} for your password reset instructions.
          </AlertPanel>
        </div>
      ) : (
        <form onSubmit={handleReset} className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4">
          {error ? <AlertPanel tone="problem" title="Error">{error}</AlertPanel> : null}
          <div>
            <FieldLabel htmlFor="reset-email" required>Email</FieldLabel>
            <TextInput id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" className="w-full">Send reset link</Button>
          <Link href="/login" className="block text-xs underline text-[#0A2463]">Back to sign in</Link>
        </form>
      )}
    </div>
  );
}
