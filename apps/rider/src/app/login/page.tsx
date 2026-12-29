"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { createBrowserSupabase } from "@/lib/supabase-browser";

const RiderLoginSchema = z.object({
  email: z.string().trim().email("Enter your staff email address"),
  password: z.string().min(6, "Enter your password"),
});

export default function RiderLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{ email?: string; password?: string }>({});
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = RiderLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0],
        password: flat.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    setLoading(true);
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
    router.push("/today");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#061538] flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] rounded-xl bg-white p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#D8DCE6]">
          <span className="hms-logo-surface inline-flex items-center overflow-hidden rounded-lg bg-white px-2 py-1">
            <img
              src="/logo.webp"
              alt="Happy Men Shipping Ltd."
              width={560}
              height={280}
              className="block h-9 w-auto object-contain"
            />
          </span>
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
        <form noValidate onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <FieldLabel htmlFor="rider-email" required>Rider email</FieldLabel>
            <TextInput
              id="rider-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              error={fieldErrors.email}
            />
          </div>
          <div>
            <FieldLabel htmlFor="rider-pw" required>Password</FieldLabel>
            <TextInput
              id="rider-pw"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              error={fieldErrors.password}
            />
          </div>
          <Button type="submit" variant="primary" size="rider" loading={loading}>Sign in</Button>
        </form>
      </div>
    </div>
  );
}
