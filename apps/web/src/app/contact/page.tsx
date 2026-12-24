import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { BranchStatusBadge } from "@/components/BranchStatusBadge";
import { ContactEnquiryForm } from "@/components/ContactEnquiryForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "UK warehouse and Ghana branch addresses, opening hours, phone numbers, and WhatsApp for Happy Men Shipping Ltd.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="font-condensed text-sm text-[#56627A]">CONTACT US</p>
      <h1 className="mt-2 font-display text-4xl text-[#0A2463]">
        UK &amp; Ghana branches
      </h1>
      <p className="mt-2 text-base text-[#56627A]">
        Office hours at both locations: Monday – Saturday, 8:00am – 5:00pm (UK: GMT/BST · Ghana: GMT).
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#0A2463]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-2xl">UK Warehouse &amp; Drop-Off</h2>
            </div>
            <BranchStatusBadge timezone="Europe/London" />
          </div>
          <p className="mt-3 text-sm text-[#0E1A33]">
            Freeman&apos;s Yard, LU7 9HL, United Kingdom
          </p>
          <p className="mt-2 font-data text-sm text-[#0A2463]">+44 7414 463551</p>
          <p className="font-data text-sm text-[#56627A]">+44 7344 934623</p>
          <div className="mt-4 overflow-hidden rounded-[6px] border border-[#D8DCE6]">
            <iframe
              title="UK Warehouse Map — Freeman's Yard, LU7 9HL"
              src="https://maps.google.com/maps?q=Freemans+Yard+LU7+9HL+UK&output=embed"
              className="h-44 w-full border-0"
              loading="lazy"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="https://maps.google.com/?q=Freemans+Yard+LU7+9HL+UK"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[6px] border border-[#D8DCE6] px-4 py-2 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
            >
              Open in Google Maps
            </a>
            <a
              href="https://wa.me/447414463551"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1E6B3A] px-4 py-2 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp UK</span>
            </a>
          </div>
        </div>

        <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#0A2463]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-2xl">Ghana Branch</h2>
            </div>
            <BranchStatusBadge timezone="Africa/Accra" />
          </div>
          <p className="mt-3 text-sm text-[#0E1A33]">
            Plot 8, 35–45 Ankwa Doboro, Nsawam Adoagyiri, Ghana
          </p>
          <p className="mt-2 font-data text-sm text-[#0A2463]">+233 55 612 1881</p>
          <p className="text-sm text-[#56627A]">info@happymenshipping.co.uk</p>
          <p className="text-sm text-[#56627A]">bookings@happymenshipping.co.uk</p>
          <div className="mt-4 overflow-hidden rounded-[6px] border border-[#D8DCE6]">
            <iframe
              title="Ghana Branch Map — Nsawam Adoagyiri"
              src="https://maps.google.com/maps?q=Ankwa+Doboro+Nsawam+Adoagyiri+Ghana&output=embed"
              className="h-44 w-full border-0"
              loading="lazy"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="https://maps.google.com/?q=Ankwa+Doboro+Nsawam+Adoagyiri+Ghana"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[6px] border border-[#D8DCE6] px-4 py-2 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
            >
              Open in Google Maps
            </a>
            <a
              href="tel:+233556121881"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#0A2463] px-4 py-2 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Call Ghana</span>
            </a>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <ContactEnquiryForm />
      </div>

      <div className="mt-8 rounded-[8px] border border-[#D8DCE6] bg-[#EEF2F8] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl text-[#0A2463]">Looking for a shipping price?</h2>
          <p className="text-sm text-[#56627A]">
            Use our Get a Quote form so your request lands directly in our quote inbox.
          </p>
        </div>
        <Link
          href="/quote"
          className="rounded-[6px] bg-[#B3141F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8E0E17]"
        >
          Get a quote
        </Link>
      </div>
    </div>
  );
}
