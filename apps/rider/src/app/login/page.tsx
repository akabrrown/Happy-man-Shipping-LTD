"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";

export default function RiderLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleLogin(e: React.FormEvent) {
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
    router.push("/today");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#061538] flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] rounded-[8px] bg-white p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#D8DCE6]">
          <img
            src="/logo.webp"
            alt="Happy Men Shipping Ltd."
            width={560}
            height={280}
            className="h-11 w-auto object-contain"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#56627A]">Rider App</p>
            <h1 className="text-xl font-bold text-[#0A2463] leading-tight">Sign In</h1>
          </div>
        </div>
        {error ? (
          <div className="mt-4">
            <AlertPanel tone="problem" title="Sign-in failed">{error}</AlertPanel>
          </div>
        ) : null}
        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <FieldLabel htmlFor="rider-email" required>Rider email</FieldLabel>
            <TextInput id="rider-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="rider-pw" required>Password</FieldLabel>
            <TextInput id="rider-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" size="rider" loading={loading}>Sign in</Button>
        </form>
      </div>
    </div>
  );
}
