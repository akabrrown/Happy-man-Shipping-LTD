import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk";
  const routes = [
    "",
    "/about",
    "/services",
    "/how-it-works",
    "/rates",
    "/quote",
    "/track",
    "/faqs",
    "/testimonials",
    "/gallery",
    "/contact",
    "/terms",
    "/privacy",
    "/cookies",
    "/prohibited-items",
    "/claims",
    "/refunds",
    "/delivery-storage",
    "/customs-duties",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
  }));
}
