"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [magicSent, setMagicSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    router.push("/account/shipments");
    router.refresh();
  }

  async function handleMagicLink() {
    if (!email) {
      setError("Enter your email address first.");
      return;
    }
    setLoading(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/account/shipments` },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setMagicSent(true);
  }

  return (
    <div className="mx-auto max-w-[440px] px-4 py-14">
      <p className="font-condensed text-xs text-[#56627A]">CUSTOMER PORTAL</p>
      <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Sign in</h1>
      <p className="mt-2 text-sm text-[#56627A]">
        View your shipments, quotes, invoices, and saved Ghana recipients.
      </p>

      {error ? (
        <div className="mt-4">
          <AlertPanel tone="problem" title="Sign-in failed">
            {error}
          </AlertPanel>
        </div>
      ) : null}
      {magicSent ? (
        <div className="mt-4">
          <AlertPanel tone="good" title="Check your email">
            We sent a one-click sign-in link to {email}.
          </AlertPanel>
        </div>
      ) : null}

      <form
        onSubmit={handlePasswordLogin}
        className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4"
      >
        <div>
          <FieldLabel htmlFor="email" required>Email</FieldLabel>
          <TextInput id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <FieldLabel htmlFor="password" required>Password</FieldLabel>
          <TextInput id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Sign in
        </Button>
        <Button type="button" variant="outline" className="w-full" onClick={handleMagicLink} disabled={loading}>
          Email me a sign-in link
        </Button>

        <div className="flex justify-between text-xs text-[#56627A] pt-2">
          <Link href="/register" className="underline text-[#0A2463]">Create an account</Link>
          <Link href="/reset" className="underline text-[#0A2463]">Reset password</Link>
        </div>
      </form>
    </div>
  );
}
