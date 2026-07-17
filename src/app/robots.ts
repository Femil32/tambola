import type { MetadataRoute } from "next";
import { DISALLOWED_PATHS, canonicalUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...DISALLOWED_PATHS],
    },
    sitemap: canonicalUrl("/sitemap.xml"),
  };
}
