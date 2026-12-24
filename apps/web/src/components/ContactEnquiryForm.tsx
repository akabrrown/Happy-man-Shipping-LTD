"use client";

import * as React from "react";
import { AlertPanel, Button, FieldLabel, TextInput, TextareaInput } from "@hms/ui";

export function ContactEnquiryForm() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSent(false);
    try {
      const res = await fetch("/api/v1/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone: phone || undefined, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not send message.");
        setSubmitting(false);
        return;
      }
      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error. Please try again or reach us on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="hms-bezel-shell">
      <div className="hms-bezel-core p-6 md:p-8">
        <h2 className="font-display text-2xl text-[#0A2463]">Send a general enquiry</h2>
        <p className="mt-1.5 text-sm text-[#56627A]">
          For questions about drop-off, packaging, procurement, or commercial partnerships.
        </p>

        {sent ? (
          <div className="mt-5">
            <AlertPanel tone="good" title="Message sent">
              Thank you. Our team will respond during office hours (Mon–Sat, 8:00am–5:00pm).
            </AlertPanel>
          </div>
        ) : null}

        {error ? (
          <div className="mt-5">
            <AlertPanel tone="problem" title="Could not send message">
              {error}
            </AlertPanel>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="enq-name" required>Full name</FieldLabel>
              <TextInput id="enq-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <FieldLabel htmlFor="enq-email" required>Email address</FieldLabel>
              <TextInput id="enq-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="enq-phone">Phone / WhatsApp (optional)</FieldLabel>
              <TextInput id="enq-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+44 / +233" />
            </div>
            <div>
              <FieldLabel htmlFor="enq-subject" required>Subject</FieldLabel>
              <TextInput id="enq-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Drop-off timing" required />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="enq-message" required>Message</FieldLabel>
            <TextareaInput id="enq-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
          </div>

          <Button type="submit" variant="primary" loading={submitting}>
            Send enquiry
          </Button>
        </form>
      </div>
    </div>
  );
}
