import type { Metadata } from "next";

export const SITE = {
  name: "Web Tambola",
  tagline: "Play Tambola online with friends",
  description:
    "Free online Tambola (Housie). Host a game night with real-time number calling, digital tickets, and automatic claim verification — no download required.",
  locale: "en_US",
} as const;

// Next collects opengraph-image.tsx per-directory and does NOT inherit it into a
// segment that exports its own `openGraph` object — which every page here does,
// via buildMetadata. So the image must be referenced explicitly rather than left
// to the file convention. metadataBase resolves this relative URL to an absolute one.
export const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${SITE.name} — ${SITE.tagline}`,
} as const;

const LOCALHOST_BASE_URL = "http://localhost:3000";

export function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  // A wrong canonical is worse than a failed build: localhost URLs in a
  // live sitemap tell Google to index an origin it cannot reach.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL is not set. Refusing to build production with localhost canonicals.",
    );
  }

  return LOCALHOST_BASE_URL;
}

export function canonicalUrl(path: string): string {
  const base = getBaseUrl();
  const trimmed = path.replace(/^\/+/, "").replace(/\/+$/, "");
  return trimmed ? `${base}/${trimmed}` : `${base}/`;
}

export type IndexableRoute = {
  path: string;
  priority: number;
  changeFrequency:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
};

export const ROUTES: readonly IndexableRoute[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/docs", priority: 0.8, changeFrequency: "monthly" },
  { path: "/docs/host", priority: 0.8, changeFrequency: "monthly" },
  { path: "/docs/player", priority: 0.8, changeFrequency: "monthly" },
  { path: "/join", priority: 0.7, changeFrequency: "monthly" },
  { path: "/signup", priority: 0.6, changeFrequency: "monthly" },
];

export const DISALLOWED_PATHS: readonly string[] = [
  "/api/",
  "/dashboard/",
  "/game/",
];

export type BuildMetadataOptions = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
};

export function buildMetadata({
  title,
  description,
  path,
  noIndex = false,
}: BuildMetadataOptions): Metadata {
  const url = canonicalUrl(path);

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE.name,
      locale: SITE.locale,
      type: "website",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}
