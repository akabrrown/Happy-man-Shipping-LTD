import type { CustomerRegion } from "@hms/types";

export interface PortalRegionConfig {
  region: CustomerRegion;
  badge: string;
  headline: string;
  branchName: string;
  branchAddress: string;
  branchHours: string;
  phoneDisplay: string;
  whatsappHref: string;
  primaryGateway: "stripe" | "paystack";
}

export function getPortalRegionConfig(region: CustomerRegion): PortalRegionConfig {
  if (region === "GH") {
    return {
      region: "GH",
      badge: "Ghana Receiver & Shopper View",
      headline: "Track incoming UK parcels, request UK shopping, or pay in GHS",
      branchName: "Nsawam Adoagyiri Branch",
      branchAddress: "Plot 8, 35-45 Ankwa Doboro, Nsawam Adoagyiri",
      branchHours: "Mon–Sat 8am–5pm GMT",
      phoneDisplay: "+233 55 612 1881",
      whatsappHref:
        "https://wa.me/233556121881?text=Hello%20Happy%20Men%20Shipping%20Ghana%2C%20I%20would%20like%20help%20with%20my%20delivery.",
      primaryGateway: "paystack",
    };
  }

  return {
    region: "GB",
    badge: "UK Sender View",
    headline: "Book UK-to-Ghana freight, schedule collection, or manage Ghana recipients",
    branchName: "UK Warehouse & Drop-Off",
    branchAddress: "Freeman's Yard, LU7 9HL, United Kingdom",
    branchHours: "Mon–Sat 8am–5pm GMT/BST",
    phoneDisplay: "+44 7414 463551",
    whatsappHref:
      "https://wa.me/447414463551?text=Hello%20Happy%20Men%20Shipping%20UK%2C%20I%20would%20like%20help%20with%20a%20shipment.",
    primaryGateway: "stripe",
  };
}

/**
 * Generates normalized phone matching variants (e.g. "+233556121881" and "0556121881")
 * so Ghana receivers match incoming shipments even if the UK sender entered a local format.
 */
export function buildPhoneMatchVariants(phone?: string | null): string[] {
  const cleaned = (phone ?? "").trim().replace(/[\s()-]/g, "");
  if (!cleaned) return [];
  const variants = new Set<string>([cleaned]);
  if (cleaned.startsWith("+233") && cleaned.length === 13) {
    variants.add(`0${cleaned.slice(4)}`);
  } else if (/^0[25]\d{8}$/.test(cleaned)) {
    variants.add(`+233${cleaned.slice(1)}`);
  }
  return Array.from(variants);
}
