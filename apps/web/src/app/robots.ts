import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/account/", "/b/", "/quote/", "/*?*"],
      },
      {
        userAgent: ["GPTBot", "Bytespider", "CCBot", "PerplexityBot", "Amazonbot"],
        disallow: "/",
      },
    ],
    sitemap: `${process.env.NEXT_PUBLIC_WEB_URL ?? "https://happymenshipping.co.uk"}/sitemap.xml`,
  };
}
