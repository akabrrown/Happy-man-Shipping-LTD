import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export default async function QuoteThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;

  return (
    <div className="mx-auto max-w-[680px] px-4 py-16">
      <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-8">
        <div className="flex items-center gap-3 text-[#1E6B3A]">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          <h1 className="font-display text-3xl text-[#0A2463]">Quote request received</h1>
        </div>
        {ref ? (
          <p className="mt-4 text-sm text-[#56627A]">
            Your reference: <span className="font-data text-base text-[#0A2463]">{ref}</span>
          </p>
        ) : null}
        <p className="mt-3 text-base text-[#0E1A33]">
          Our UK &amp; Ghana team has received your request. We review quotes manually and respond
          within 4 working hours (Monday–Saturday, 8:00am–5:00pm).
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-[6px] border border-[#D8DCE6] px-4 py-2.5 text-sm font-semibold text-[#0A2463] hover:bg-[#EEF2F8]"
          >
            Back to home
          </Link>
          <a
            href="https://wa.me/447414463551"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-[6px] bg-[#1E6B3A] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
