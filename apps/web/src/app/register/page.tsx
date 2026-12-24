"use client";

import * as React from "react";
import Link from "next/link";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, kind: "customer" },
        emailRedirectTo: `${window.location.origin}/account/shipments`,
      },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setDone(true);
  }

  return (
    <div className="mx-auto max-w-[440px] px-4 py-14">
      <p className="font-condensed text-xs text-[#56627A]">CUSTOMER PORTAL</p>
      <h1 className="mt-1 font-display text-3xl text-[#0A2463]">Create account</h1>

      {done ? (
        <div className="mt-6">
          <AlertPanel tone="good" title="Verify your email">
            We sent a verification link to {email}. Confirm it to access your portal and claim any
            guest bookings.
          </AlertPanel>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-[8px] border border-[#D8DCE6] bg-white p-6 space-y-4"
        >
          {error ? <AlertPanel tone="problem" title="Registration error">{error}</AlertPanel> : null}
          <div>
            <FieldLabel htmlFor="fullName" required>Full name</FieldLabel>
            <TextInput id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="email" required>Email</FieldLabel>
            <TextInput id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="password" required>Password</FieldLabel>
            <TextInput id="password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            Create account
          </Button>
          <p className="text-xs text-[#56627A]">
            Already registered?{" "}
            <Link href="/login" className="underline text-[#0A2463]">Sign in</Link>
          </p>
        </form>
      )}
    </div>
  );
}
