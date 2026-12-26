import { cache } from "react";
import { getPublicClient } from "@hms/database";

export interface DepartureItem {
  id: string;
  mode: "air" | "sea";
  departs_on: string;
  book_by: string | null;
  note: string | null;
}

export interface PublishedFaq {
  slug: string;
  question: string;
  answer: string;
  category: string;
}

export interface PublishedTestimonial {
  slug: string;
  name: string;
  city: string;
  quote: string;
}

const FALLBACK_FAQS: PublishedFaq[] = [
  {
    slug: "transit-times",
    category: "Sending",
    question: "How often do shipments depart the UK?",
    answer:
      "Both air freight and sea freight consignments depart weekly from our UK warehouse at Freeman's Yard, LU7 9HL. Contact us on WhatsApp for the next cut-off date.",
  },
  {
    slug: "liquids-packaging",
    category: "Sending",
    question: "Can I send liquids, toiletries, or oils?",
    answer:
      "Yes, provided all liquids are securely sealed, boxed, or wrapped to protect surrounding cargo. See our Prohibited & Restricted Items policy for full guidance.",
  },
  {
    slug: "custom-quotes",
    category: "Prices",
    question: "Why do you provide custom quotes instead of a flat rate table?",
    answer:
      "Every shipment varies by freight mode, item category, collection postcode, and Ghana delivery region. Request a quote in under two minutes and we reply within 4 working hours.",
  },
  {
    slug: "customs-duties",
    category: "Customs",
    question: "Are Ghana customs duties included in my shipping quote?",
    answer:
      "Unless explicitly listed on your quote, Ghana port charges, customs inspection, and import duties are payable by the receiver upon clearance.",
  },
  {
    slug: "payment-methods",
    category: "Payments",
    question: "Which payment methods do you accept?",
    answer:
      "We accept UK bank transfer (GBP), Ghana bank transfer (GHS), Mobile Money (MTN MoMo, Telecel Cash, AT), debit/credit cards, and cash at our branches.",
  },
];

/**
 * Fast-path guard: skip network calls entirely when Supabase env vars are missing
 * or still set to placeholder values, preventing multi-second DNS/TCP hangs during SSR.
 */
function hasLiveSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  if (url.includes("placeholder") || url.includes("your-project") || anonKey.includes("placeholder") || anonKey.includes("your-anon-key")) return false;
  return true;
}

async function withTimeout<T>(promise: PromiseLike<T>, ms = 2500): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Supabase query timeout")), ms)
    ),
  ]);
}

export const getNextDepartures = cache(async (): Promise<DepartureItem[]> => {
  if (!hasLiveSupabaseConfig()) return [];
  try {
    const supabase = getPublicClient();
    const { data, error } = await withTimeout<any>(
      supabase
        .from("departures")
        .select("id, mode, departs_on, book_by, note")
        .eq("active", true)
        .gte("departs_on", new Date().toISOString().slice(0, 10))
        .order("departs_on", { ascending: true })
        .limit(4)
    );
    if (!error && data && data.length > 0) {
      return data as DepartureItem[];
    }
  } catch {
    // Fallback on timeout or connection error
  }
  return [];
});

export const getPublishedFaqs = cache(async (): Promise<PublishedFaq[]> => {
  if (!hasLiveSupabaseConfig()) return FALLBACK_FAQS;
  try {
    const supabase = getPublicClient();
    const { data, error } = await withTimeout<any>(
      supabase
        .from("content_items")
        .select("slug, published")
        .eq("kind", "faq")
        .eq("status", "published")
        .order("sort_order", { ascending: true })
    );
    if (!error && data && data.length > 0) {
      return data.map((row: any) => {
        const pub = row.published as Record<string, string>;
        return {
          slug: row.slug,
          question: pub.question ?? "",
          answer: pub.answer ?? "",
          category: pub.category ?? "General",
        };
      });
    }
  } catch {
    // Fallback on timeout or connection error
  }
  return FALLBACK_FAQS;
});

export const getPublishedTestimonials = cache(async (): Promise<PublishedTestimonial[]> => {
  if (!hasLiveSupabaseConfig()) return [];
  try {
    const supabase = getPublicClient();
    const { data, error } = await withTimeout<any>(
      supabase
        .from("content_items")
        .select("slug, published")
        .eq("kind", "testimonial")
        .eq("status", "published")
        .order("sort_order", { ascending: true })
    );
    if (!error && data && data.length > 0) {
      return data.map((row: any) => {
        const pub = row.published as Record<string, string>;
        return {
          slug: row.slug,
          name: pub.name ?? "Customer",
          city: pub.city ?? "",
          quote: pub.quote ?? "",
        };
      });
    }
  } catch {
    // No unverified testimonials shown
  }
  return [];
});

export const getPublishedPolicy = cache(async (slug: string): Promise<{
  slug: string;
  version: number;
  title: string;
  body_md: string;
  published_at: string | null;
} | null> => {
  if (!hasLiveSupabaseConfig()) return null;
  try {
    const supabase = getPublicClient();
    const { data, error } = await withTimeout<any>(
      supabase
        .from("policy_versions")
        .select("slug, version, title, body_md, published_at")
        .eq("slug", slug)
        .eq("status", "published")
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle()
    );
    if (!error && data) {
      return data;
    }
  } catch {
    // Fallback below
  }
  return null;
});

