import { describe, it, expect, afterEach, vi } from "vitest";
import {
  SITE,
  ROUTES,
  DISALLOWED_PATHS,
  getBaseUrl,
  canonicalUrl,
  buildMetadata,
} from "./seo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getBaseUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL when set", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    expect(getBaseUrl()).toBe("https://webtambola.com");
  });

  it("strips trailing slashes from the configured URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com///");
    expect(getBaseUrl()).toBe("https://webtambola.com");
  });

  it("falls back to localhost outside production", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(getBaseUrl()).toBe("http://localhost:3000");
  });

  // This guard is the whole reason the design is domain-agnostic.
  // Falling back to localhost in production would publish unreachable
  // canonicals and sitemap entries to a live site.
  it("throws in production when NEXT_PUBLIC_SITE_URL is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getBaseUrl()).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});

describe("canonicalUrl", () => {
  it("returns the base with a trailing slash for the root path", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    expect(canonicalUrl("/")).toBe("https://webtambola.com/");
  });

  it("joins a nested path without doubling slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    expect(canonicalUrl("/docs/host")).toBe(
      "https://webtambola.com/docs/host",
    );
  });

  it("tolerates a path missing its leading slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    expect(canonicalUrl("docs")).toBe("https://webtambola.com/docs");
  });

  it("tolerates a trailing slash on the path", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    expect(canonicalUrl("/join/")).toBe("https://webtambola.com/join");
  });
});

describe("buildMetadata", () => {
  it("sets the canonical URL for the given path", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    const meta = buildMetadata({
      title: "Join a Game",
      description: "Enter a game code.",
      path: "/join",
    });
    expect(meta.alternates?.canonical).toBe(
      "https://webtambola.com/join",
    );
  });

  it("marks pages indexable by default", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    const meta = buildMetadata({
      title: "Join a Game",
      description: "Enter a game code.",
      path: "/join",
    });
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  it("emits index:false and follow:false when noIndex is set", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    const meta = buildMetadata({
      title: "Log In",
      description: "Log in to your account.",
      path: "/login",
      noIndex: true,
    });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  // Next does not inherit the opengraph-image.tsx file convention into segments
  // that export their own openGraph object, so the image must be explicit here.
  // Without this, every page except the landing page renders no og:image at all.
  it("sets a shared openGraph image so every page gets one", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
    const meta = buildMetadata({
      title: "Home",
      description: "Play Tambola.",
      path: "/",
    });
    expect(meta.openGraph?.images).toEqual([
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Web Tambola — Play Tambola online with friends",
      },
    ]);
  });
});

describe("route tables", () => {
  it("uses the brand name Web Tambola", () => {
    expect(SITE.name).toBe("Web Tambola");
  });

  it("lists exactly the six indexable routes from the spec", () => {
    expect(ROUTES.map((r) => r.path)).toEqual([
      "/",
      "/docs",
      "/docs/host",
      "/docs/player",
      "/join",
      "/signup",
    ]);
  });

  it("disallows the private path prefixes", () => {
    expect([...DISALLOWED_PATHS]).toEqual([
      "/api/",
      "/dashboard/",
      "/game/",
    ]);
  });
});
