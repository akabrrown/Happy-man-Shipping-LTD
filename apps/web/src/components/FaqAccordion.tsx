"use client";

import * as React from "react";
import Link from "next/link";
import type { PublishedFaq } from "@/lib/public-data";

export function FaqAccordion({ faqs }: { faqs: PublishedFaq[] }) {
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState("All");

  const categories = React.useMemo(
    () => ["All", ...Array.from(new Set(faqs.map((f) => f.category)))],
    [faqs]
  );

  const filtered = faqs.filter((f) => {
    const matchesCategory = activeCategory === "All" || f.category === activeCategory;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div>
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <label htmlFor="faq-search" className="sr-only">
          Search FAQs
        </label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions (e.g. liquids, customs, payment)..."
          className="flex-1 min-h-[44px] rounded-[6px] border border-[#D8DCE6] bg-white px-4 text-base text-[#0E1A33]"
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer border ${
                activeCategory === cat
                  ? "bg-[#0A2463] text-white border-[#0A2463]"
                  : "bg-white text-[#0A2463] border-[#D8DCE6] hover:bg-[#EEF2F8]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-[8px] border border-[#D8DCE6] bg-white p-6 text-sm text-[#56627A]">
            No questions match &ldquo;{query}&rdquo;.{" "}
            <Link href="/contact" className="font-semibold text-[#0A2463] underline">
              Contact our team
            </Link>{" "}
            for a direct answer.
          </div>
        ) : (
          filtered.map((faq) => (
            <details
              key={faq.slug}
              className="rounded-[8px] border border-[#D8DCE6] bg-white p-5"
            >
              <summary className="cursor-pointer font-semibold text-[#0A2463]">
                <span className="mr-2 font-condensed text-xs text-[#C9A24B]">{faq.category}</span>
                {faq.question}
              </summary>
              <p className="mt-3 text-sm text-[#0E1A33]">{faq.answer}</p>
              <p className="mt-3 text-xs text-[#56627A]">
                Still need help?{" "}
                <Link href="/contact" className="font-semibold text-[#0A2463] underline">
                  Contact us
                </Link>{" "}
                or message{" "}
                <a
                  href="https://wa.me/447414463551"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1E6B3A] underline"
                >
                  WhatsApp +44 7414 463551
                </a>
                .
              </p>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
