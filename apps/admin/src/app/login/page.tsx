"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#061538] px-4">
      <div className="w-full max-w-[420px] rounded-[8px] bg-white p-8 border border-[#D8DCE6]">
        <div className="flex flex-col items-start gap-2.5 pb-4 border-b border-[#D8DCE6]">
          <img
            src="/logo.webp"
            alt="Happy Men Shipping Ltd."
            width={560}
            height={280}
            className="h-12 w-auto object-contain"
          />
          <div>
            <p className="font-condensed text-xs text-[#56627A]">STAFF PORTAL</p>
            <h1 className="font-display text-2xl text-[#0A2463]">Operations Sign-In</h1>
          </div>
        </div>

        {error ? (
          <div className="mt-4">
            <AlertPanel tone="problem" title="Sign-in failed">{error}</AlertPanel>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <FieldLabel htmlFor="staff-email" required>Staff email</FieldLabel>
            <TextInput id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="staff-password" required>Password</FieldLabel>
            <TextInput id="staff-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
