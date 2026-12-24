"use client";

import * as React from "react";
import { MessageCircle, X } from "lucide-react";

const WHATSAPP_NUMBER = "447414463551";

const PROMPTS = [
  {
    label: "Request a shipping quote",
    text: "Hello Happy Men Shipping, I would like a shipping quote from the UK to Ghana.",
  },
  {
    label: "Check my shipment status",
    text: "Hello Happy Men Shipping, I would like an update on my tracking number: ",
  },
  {
    label: "General enquiry",
    text: "Hello Happy Men Shipping, I have a general question about your services.",
  },
];

export function WhatsAppFloat() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-30">
      {open ? (
        <div className="mb-3 w-72 rounded-[8px] border border-[#D8DCE6] bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-[#D8DCE6] pb-2">
            <div>
              <p className="font-semibold text-sm text-[#0A2463]">Chat on WhatsApp</p>
              <p className="text-xs text-[#56627A]">Mon–Sat 8am–5pm · +44 7414 463551</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp options"
              className="text-[#56627A] hover:text-[#0E1A33]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {PROMPTS.map((p) => (
              <a
                key={p.label}
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(p.text)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-[6px] border border-[#D8DCE6] bg-[#FAF7F0] px-3 py-2 text-sm font-medium text-[#0A2463] hover:bg-[#EEF2F8]"
              >
                {p.label}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open WhatsApp chat menu"
        className="hidden md:flex h-13 items-center gap-2 rounded-full bg-[#1E6B3A] px-4 text-sm font-semibold text-white shadow-md hover:bg-[#17552E] cursor-pointer"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span>WhatsApp</span>
      </button>
    </div>
  );
}
