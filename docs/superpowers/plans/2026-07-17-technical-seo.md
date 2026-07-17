# Technical SEO Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the app a complete technical SEO baseline — metadata, canonicals, robots, sitemap, OpenGraph image, structured data — so it is rankable and shareable on deployment.

**Architecture:** One new leaf module `src/lib/seo.ts` is the single source of truth for the site's base URL, indexable route list, and metadata construction. Every page calls `buildMetadata()`; `robots.ts` and `sitemap.ts` read the same route list. All absolute URLs derive from `NEXT_PUBLIC_SITE_URL`, because the production domain is undecided.

**Tech Stack:** Next.js 16.1.1 (App Router), React 19.2.3, TypeScript, Vitest 4 (jsdom), `next/og` (ships with Next — no new dependency).

**Spec:** `docs/superpowers/specs/2026-07-17-technical-seo-design.md`

## Global Constraints

- Brand name is exactly **`Web Tambola`**. Never "Tambola Inc.", never "Temp Init".
- **`buildMetadata` must always set `openGraph.images` explicitly, from the shared `OG_IMAGE` descriptor.** Next collects the `opengraph-image.tsx` file convention per-directory and does **not** inherit it into a segment that exports its own `openGraph` object — every page here does, via `buildMetadata`. Omitting the `images` key is not sufficient to inherit the file convention; it only leaves the segment with no OG image at all. That is exactly what happened during execution: with `images` omitted, `og:image` appeared on `/` only, because only the root segment lacked a competing `openGraph` object.
- `src/lib` is fan-out 0 per `CLAUDE.md` — `seo.ts` and `structured-data.ts` may import each other and `next` types, nothing from `src/features` or `src/app`.
- Tests sit beside source as `*.test.ts`, per repo convention.
- Package manager is **pnpm**. No Prettier — ESLint only.
- Do **not** create or edit any `.env*` file. A PreToolUse hook blocks it, intentionally. Setting `NEXT_PUBLIC_SITE_URL` is the user's job at launch.
- `"use client"` pages cannot export `metadata`. Next ignores it silently. Two auth pages are client components — they get a sibling `layout.tsx` instead (Task 6).

---

### Task 1: SEO core module

The foundation. Every later task consumes this.

**Files:**
- Create: `src/lib/seo.ts`
- Test: `src/lib/seo.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `SITE` — `{ name: "Web Tambola", tagline: string, description: string, locale: "en_US" }`
  - `getBaseUrl(): string`
  - `canonicalUrl(path: string): string`
  - `ROUTES: readonly IndexableRoute[]` where `IndexableRoute = { path: string; priority: number; changeFrequency: "always"|"hourly"|"daily"|"weekly"|"monthly"|"yearly"|"never" }`
  - `DISALLOWED_PATHS: readonly string[]`
  - `buildMetadata(options: { title: string; description: string; path: string; noIndex?: boolean }): Metadata`

- [ ] **Step 1: Write the failing test**

Create `src/lib/seo.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/seo.test.ts --run`
Expected: FAIL — `Failed to resolve import "./seo"`.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/seo.ts`:

```ts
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
    // images is set explicitly from OG_IMAGE — see Global Constraints. Next
    // does not inherit the opengraph-image.tsx file convention into a segment
    // that exports its own openGraph object, so omitting this key would leave
    // every page but the landing page with no og:image.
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
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/seo.test.ts --run`
Expected: PASS — 15 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/seo.ts src/lib/seo.test.ts
git commit -m "feat(seo): add seo core module with base URL guard"
```

---

### Task 2: robots.ts

**Files:**
- Create: `src/app/robots.ts`
- Test: `src/app/robots.test.ts`

**Interfaces:**
- Consumes: `DISALLOWED_PATHS`, `canonicalUrl` from `@/lib/seo` (Task 1).
- Produces: default export `robots(): MetadataRoute.Robots`.

- [ ] **Step 1: Write the failing test**

Create `src/app/robots.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import robots from "./robots";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots", () => {
  it("allows crawling the site root", () => {
    const result = robots();
    expect(result.rules).toMatchObject({ userAgent: "*", allow: "/" });
  });

  it("disallows the private path prefixes", () => {
    const result = robots();
    expect(result.rules).toMatchObject({
      disallow: ["/api/", "/dashboard/", "/game/"],
    });
  });

  it("points to an absolute sitemap URL", () => {
    expect(robots().sitemap).toBe("https://webtambola.com/sitemap.xml");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/app/robots.test.ts --run`
Expected: FAIL — `Failed to resolve import "./robots"`.

- [ ] **Step 3: Write minimal implementation**

Create `src/app/robots.ts`:

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test src/app/robots.test.ts --run`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/app/robots.ts src/app/robots.test.ts
git commit -m "feat(seo): add robots.txt route"
```

---

### Task 3: sitemap.ts

**Files:**
- Create: `src/app/sitemap.ts`
- Test: `src/app/sitemap.test.ts`

**Interfaces:**
- Consumes: `ROUTES`, `DISALLOWED_PATHS`, `canonicalUrl` from `@/lib/seo` (Task 1).
- Produces: default export `sitemap(): MetadataRoute.Sitemap`.

`lastModified` is deliberately omitted. There is no real change data to report, and stamping `new Date()` at build time would claim every page changed on every deploy — a freshness signal that is simply false.

- [ ] **Step 1: Write the failing test**

Create `src/app/sitemap.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import sitemap from "./sitemap";
import { DISALLOWED_PATHS } from "@/lib/seo";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("sitemap", () => {
  it("lists every indexable route as an absolute URL", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://webtambola.com/",
      "https://webtambola.com/docs",
      "https://webtambola.com/docs/host",
      "https://webtambola.com/docs/player",
      "https://webtambola.com/join",
      "https://webtambola.com/signup",
    ]);
  });

  it("gives the landing page top priority", () => {
    const landing = sitemap().find(
      (entry) => entry.url === "https://webtambola.com/",
    );
    expect(landing?.priority).toBe(1);
  });

  // Catches the drift case: someone adds a page under a private prefix
  // and wires it into ROUTES by mistake.
  it("leaks no disallowed path into the sitemap", () => {
    for (const entry of sitemap()) {
      for (const blocked of DISALLOWED_PATHS) {
        expect(entry.url).not.toContain(blocked);
      }
    }
  });

  it("excludes noindex routes", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).not.toContain("https://webtambola.com/login");
    expect(urls).not.toContain(
      "https://webtambola.com/forgot-password",
    );
    expect(urls).not.toContain("https://webtambola.com/reset-password");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/app/sitemap.test.ts --run`
Expected: FAIL — `Failed to resolve import "./sitemap"`.

- [ ] **Step 3: Write minimal implementation**

Create `src/app/sitemap.ts`:

```ts
import type { MetadataRoute } from "next";
import { ROUTES, canonicalUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: canonicalUrl(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test src/app/sitemap.test.ts --run`
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/app/sitemap.ts src/app/sitemap.test.ts
git commit -m "feat(seo): add sitemap.xml route"
```

---

### Task 4: Root layout and landing metadata

Replaces the `create-next-app` scaffold metadata — the headline defect.

**Files:**
- Modify: `src/app/layout.tsx:1-21`
- Modify: `src/app/page.tsx:1-8`

**Interfaces:**
- Consumes: `SITE`, `getBaseUrl`, `buildMetadata` from `@/lib/seo` (Task 1).
- Produces: root title template `%s | Web Tambola`, inherited by every page that does not define its own template.

- [ ] **Step 1: Replace the scaffold metadata in the root layout**

In `src/app/layout.tsx`, add to the existing imports:

```ts
import { SITE, getBaseUrl } from "@/lib/seo";
```

Replace this block:

```ts
export const metadata: Metadata = {
  title: "Create Next App",
  description: "Generated by create next app",
};
```

with:

```ts
export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    siteName: SITE.name,
    locale: SITE.locale,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};
```

Leave the rest of the file — fonts, `<html lang="en">`, `Toaster` — untouched.

- [ ] **Step 2: Add landing metadata and fix the dead logo link**

In `src/app/page.tsx`, replace the import block:

```ts
import Link from "next/link";
import { Button } from "@/components/ui/button";
```

with:

```ts
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Play Tambola Online Free",
  description:
    "Host or join a free online Tambola (Housie) game. Real-time number calling, digital tickets, and automatic claim verification — no download, no signup to play.",
  path: "/",
});
```

Then fix the logo's dead link. Replace:

```tsx
<Link className="flex items-center justify-center" href="#">
  <span className="font-bold text-xl">Tambola</span>
</Link>
```

with:

```tsx
<Link className="flex items-center justify-center" href="/">
  <span className="font-bold text-xl">Web Tambola</span>
</Link>
```

Note: the footer's `href="#"` links for Terms and Privacy are also dead, but those pages do not exist. Out of scope — leave them.

- [ ] **Step 3: Verify the rendered tags**

Run: `pnpm dev`

Then in a second terminal:

```bash
curl -s http://localhost:3000 | grep -iE '<title>|og:title|og:image|canonical'
```

Expected: a `<title>` reading `Play Tambola Online Free | Web Tambola`, an `og:title`, and `<link rel="canonical" href="http://localhost:3000/"/>`.
Expected: **no** `og:image` yet — the image is Task 8. Its absence here is correct, not a bug.

Stop the dev server.

- [ ] **Step 4: Run the full test suite and lint**

Run: `pnpm test --run && pnpm lint`
Expected: PASS, no lint errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/layout.tsx src/app/page.tsx
git commit -m "feat(seo): replace scaffold metadata, add landing metadata"
```

---

### Task 5: Docs metadata

The docs section is the main informational-keyword asset. It already has a title template and per-page metadata; this rebrands it and adds canonicals.

**Files:**
- Modify: `src/app/(docs)/layout.tsx:1-21`
- Modify: `src/app/(docs)/docs/page.tsx:13-17`
- Modify: `src/app/(docs)/docs/host/page.tsx:3-7`
- Modify: `src/app/(docs)/docs/player/page.tsx:4-8`

**Interfaces:**
- Consumes: `SITE`, `buildMetadata` from `@/lib/seo` (Task 1).
- Produces: docs title template `%s | Web Tambola Docs`, overriding the root template for docs children.

The docs layout keeps only a title template and description — it deliberately does **not** call `buildMetadata`. A canonical set on the layout would be inherited by any child that forgot its own, silently pointing three pages at `/docs`. Each page sets its own canonical instead.

- [ ] **Step 1: Rebrand the docs layout metadata**

In `src/app/(docs)/layout.tsx`, add to the imports:

```ts
import { SITE } from "@/lib/seo";
```

Replace this block:

```ts
export const metadata: Metadata = {
  title: {
    template: "%s | Tambola Docs",
    default: "Documentation | Tambola",
  },
  description:
    "Learn how to host and play Tambola games with our comprehensive guides.",
  openGraph: {
    title: "Tambola Documentation",
    description:
      "Comprehensive guides for hosting and playing online Tambola games.",
    type: "website",
  },
};
```

with:

```ts
export const metadata: Metadata = {
  title: {
    template: `%s | ${SITE.name} Docs`,
    default: `Documentation | ${SITE.name}`,
  },
  description:
    "Learn how to host and play Tambola (Housie) games online, with complete guides for hosts and players.",
};
```

The `openGraph` block is removed on purpose: OG title and description now come from each page's `buildMetadata`, and site-level OG fields are inherited from the root layout.

Leave the component body — `ThemeProvider`, sidebar, header — untouched.

- [ ] **Step 2: Add canonical metadata to the docs index**

In `src/app/(docs)/docs/page.tsx`, add to the imports:

```ts
import { buildMetadata } from "@/lib/seo";
```

Replace:

```ts
export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Learn how to host and play Tambola games with our comprehensive guides.",
};
```

with:

```ts
export const metadata: Metadata = buildMetadata({
  title: "Documentation",
  description:
    "Complete guides for hosting and playing Tambola (Housie) online — game setup, tickets, prize patterns, and claims.",
  path: "/docs",
});
```

- [ ] **Step 3: Add canonical metadata to the host guide**

In `src/app/(docs)/docs/host/page.tsx`, add to the imports:

```ts
import { buildMetadata } from "@/lib/seo";
```

Replace:

```ts
export const metadata: Metadata = {
  title: "Host Guide",
  description:
    "Learn how to create, customize, and manage Tambola games as a host.",
};
```

with:

```ts
export const metadata: Metadata = buildMetadata({
  title: "Host Guide",
  description:
    "How to host a Tambola game online: create a game, choose prize patterns and points, share the game code, call numbers, and verify claims.",
  path: "/docs/host",
});
```

- [ ] **Step 4: Add canonical metadata to the player guide**

In `src/app/(docs)/docs/player/page.tsx`, add to the imports:

```ts
import { buildMetadata } from "@/lib/seo";
```

Replace:

```ts
export const metadata: Metadata = {
  title: "Player Guide",
  description:
    "Learn how to join games, understand your ticket, and claim prizes in Tambola.",
};
```

with:

```ts
export const metadata: Metadata = buildMetadata({
  title: "Player Guide",
  description:
    "How to play Tambola online: join with a game code, read your ticket, mark numbers, and claim prize patterns like Early Five, lines, and Full House.",
  path: "/docs/player",
});
```

- [ ] **Step 5: Verify the docs title template and canonicals**

Run: `pnpm dev`

```bash
curl -s http://localhost:3000/docs/host | grep -iE '<title>|canonical'
```

Expected: `<title>Host Guide | Web Tambola Docs</title>` and `<link rel="canonical" href="http://localhost:3000/docs/host"/>`.

Stop the dev server.

- [ ] **Step 6: Run the docs tests**

Run: `pnpm test --run && pnpm lint`
Expected: PASS. `src/app/(docs)/docs/page.test.tsx` exists — if it asserts on old metadata strings, update those assertions to the new copy.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(docs)"
git commit -m "feat(seo): add canonicals and rebrand docs metadata"
```

---

### Task 6: Indexability across remaining routes

Applies the spec's indexability map to every route not yet covered.

**Files:**
- Modify: `src/app/join/page.tsx:1-9`
- Modify: `src/app/(auth)/signup/page.tsx:1-9`
- Modify: `src/app/(auth)/login/page.tsx:1-2`
- Create: `src/app/(auth)/forgot-password/layout.tsx`
- Create: `src/app/(auth)/reset-password/layout.tsx`
- Modify: `src/app/game/[gameId]/page.tsx:1-3`
- Modify: `src/app/dashboard/layout.tsx`

**Interfaces:**
- Consumes: `buildMetadata` from `@/lib/seo` (Task 1).
- Produces: nothing consumed by later tasks.

`forgot-password/page.tsx` and `reset-password/page.tsx` are `"use client"`. Client components cannot export `metadata` — Next ignores it with no error. Each therefore gets a sibling server `layout.tsx` carrying the noindex metadata, leaving the working client code alone.

- [ ] **Step 1: Migrate the join page**

In `src/app/join/page.tsx`, replace:

```ts
import type { Metadata } from "next";
import { JoinForm } from "./_components/JoinForm";

export const metadata: Metadata = {
  title: "Join a Game | Tambola",
  description:
    "Enter a game code to join a Tambola game with friends and family",
};
```

with:

```ts
import type { Metadata } from "next";
import { JoinForm } from "./_components/JoinForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Join a Tambola Game",
  description:
    "Enter a 6-digit game code to join a Tambola (Housie) game with friends and family. No account needed to play.",
  path: "/join",
});
```

The old title hardcoded `| Tambola`, which would now double against the root template. `buildMetadata` supplies the bare title and lets the template add the brand.

- [ ] **Step 2: Add indexable metadata to signup**

In `src/app/(auth)/signup/page.tsx`, add to the imports:

```ts
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
```

Then add below the imports, before the component:

```ts
export const metadata: Metadata = buildMetadata({
  title: "Sign Up",
  description:
    "Create a free Web Tambola account to host online Tambola games for friends, family, and events.",
  path: "/signup",
});
```

- [ ] **Step 3: Add noindex metadata to login**

In `src/app/(auth)/login/page.tsx`, replace:

```ts
import { LoginForm } from "@/features/auth/components/LoginForm";
import Link from "next/link";
```

with:

```ts
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Log In",
  description: "Log in to your Web Tambola account.",
  path: "/login",
  noIndex: true,
});
```

- [ ] **Step 4: Add a noindex layout for forgot-password**

Create `src/app/(auth)/forgot-password/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component and cannot export metadata,
// so the noindex directive lives here.
export const metadata: Metadata = buildMetadata({
  title: "Forgot Password",
  description: "Reset your Web Tambola account password.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
```

- [ ] **Step 5: Add a noindex layout for reset-password**

Create `src/app/(auth)/reset-password/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component and cannot export metadata,
// so the noindex directive lives here.
export const metadata: Metadata = buildMetadata({
  title: "Reset Password",
  description: "Choose a new password for your Web Tambola account.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
```

- [ ] **Step 6: Add noindex to the game lobby**

In `src/app/game/[gameId]/page.tsx`, replace:

```ts
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { GameLobbyClient } from "./game-lobby-client";
```

with:

```ts
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { GameLobbyClient } from "./game-lobby-client";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Game Lobby",
  description: "Tambola game lobby.",
  path: "/game",
  noIndex: true,
});
```

Leave the component body untouched.

- [ ] **Step 7: Add noindex to the dashboard layout**

Replace the entire contents of `src/app/dashboard/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Covers every route under /dashboard in one place.
export const metadata: Metadata = buildMetadata({
  title: "Dashboard",
  description: "Manage your Tambola games.",
  path: "/dashboard",
  noIndex: true,
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-gray-50/50">{children}</div>;
}
```

- [ ] **Step 8: Verify noindex actually renders**

Run: `pnpm dev`

```bash
curl -s http://localhost:3000/login | grep -i 'name="robots"'
curl -s http://localhost:3000/forgot-password | grep -i 'name="robots"'
curl -s http://localhost:3000/join | grep -i 'name="robots"'
```

Expected: the first two print `<meta name="robots" content="noindex,nofollow"/>`. The third prints `index,follow`.

The forgot-password check is the one that matters — it proves the client-component workaround works. If it prints nothing, the layout is not being applied.

Stop the dev server.

- [ ] **Step 9: Run the full suite**

Run: `pnpm test --run && pnpm lint`
Expected: PASS. `src/app/join/_components/JoinForm.test.tsx` exists but tests the form, not metadata — it should be unaffected.

- [ ] **Step 10: Commit**

```bash
git add src/app/join src/app/\(auth\) "src/app/game/[gameId]/page.tsx" src/app/dashboard/layout.tsx
git commit -m "feat(seo): apply indexability map to remaining routes"
```

---

### Task 7: Structured data

**Files:**
- Create: `src/components/JsonLd.tsx`
- Create: `src/lib/structured-data.ts`
- Test: `src/lib/structured-data.test.ts`
- Modify: `src/app/page.tsx` (add schema markup to the landing)
- Modify: `src/app/(docs)/docs/host/page.tsx` (add HowTo)
- Modify: `src/app/(docs)/docs/player/page.tsx` (add HowTo)

**Interfaces:**
- Consumes: `SITE`, `canonicalUrl` from `@/lib/seo` (Task 1).
- Produces:
  - `JsonLd({ data }: { data: Record<string, unknown> })` — server component
  - `websiteSchema(): Record<string, unknown>`
  - `softwareApplicationSchema(): Record<string, unknown>`
  - `howToSchema(options: { name: string; description: string; path: string; steps: { name: string; text: string }[] }): Record<string, unknown>`

- [ ] **Step 1: Write the failing test**

Create `src/lib/structured-data.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  websiteSchema,
  softwareApplicationSchema,
  howToSchema,
} from "./structured-data";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://webtambola.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("websiteSchema", () => {
  it("identifies the site by brand name and absolute URL", () => {
    expect(websiteSchema()).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Web Tambola",
      url: "https://webtambola.com/",
    });
  });
});

describe("softwareApplicationSchema", () => {
  it("declares a free game application", () => {
    expect(softwareApplicationSchema()).toMatchObject({
      "@type": "SoftwareApplication",
      applicationCategory: "GameApplication",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    });
  });
});

describe("howToSchema", () => {
  it("numbers steps from 1 in order", () => {
    const schema = howToSchema({
      name: "How to host",
      description: "Host a game.",
      path: "/docs/host",
      steps: [
        { name: "Create", text: "Create the game." },
        { name: "Share", text: "Share the code." },
      ],
    });

    expect(schema).toMatchObject({
      "@type": "HowTo",
      url: "https://webtambola.com/docs/host",
    });
    expect(schema.step).toEqual([
      {
        "@type": "HowToStep",
        position: 1,
        name: "Create",
        text: "Create the game.",
      },
      {
        "@type": "HowToStep",
        position: 2,
        name: "Share",
        text: "Share the code.",
      },
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/lib/structured-data.test.ts --run`
Expected: FAIL — `Failed to resolve import "./structured-data"`.

- [ ] **Step 3: Write the schema builders**

Create `src/lib/structured-data.ts`:

```ts
import { SITE, canonicalUrl } from "./seo";

export function websiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: canonicalUrl("/"),
    description: SITE.description,
  };
}

export function softwareApplicationSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    url: canonicalUrl("/"),
    description: SITE.description,
    applicationCategory: "GameApplication",
    operatingSystem: "Any (web browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}

export type HowToStep = {
  name: string;
  text: string;
};

export type HowToSchemaOptions = {
  name: string;
  description: string;
  path: string;
  steps: HowToStep[];
};

export function howToSchema({
  name,
  description,
  path,
  steps,
}: HowToSchemaOptions): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    url: canonicalUrl(path),
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test src/lib/structured-data.test.ts --run`
Expected: PASS — 3 tests.

- [ ] **Step 5: Create the JsonLd component**

Create `src/components/JsonLd.tsx`:

```tsx
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // Escaping `<` prevents a `</script>` sequence in any string
        // value from closing the tag early.
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
```

- [ ] **Step 6: Add WebSite and SoftwareApplication to the landing**

In `src/app/page.tsx`, add to the imports:

```ts
import { JsonLd } from "@/components/JsonLd";
import {
  websiteSchema,
  softwareApplicationSchema,
} from "@/lib/structured-data";
```

Then, inside the component's returned JSX, add both tags as the first children of the outer `<div className="flex flex-col min-h-screen">`, immediately before `<header`:

```tsx
<JsonLd data={websiteSchema()} />
<JsonLd data={softwareApplicationSchema()} />
```

- [ ] **Step 7: Add the HowTo schema to the host guide**

In `src/app/(docs)/docs/host/page.tsx`, add to the imports:

```ts
import { JsonLd } from "@/components/JsonLd";
import { howToSchema } from "@/lib/structured-data";
```

Add this constant below the `metadata` export, before the component:

```ts
const hostHowTo = howToSchema({
  name: "How to host a Tambola game online",
  description:
    "Create, configure, share, and run an online Tambola (Housie) game as the host.",
  path: "/docs/host",
  steps: [
    {
      name: "Create the game",
      text: "Enter a game title, configure the options, and create the game from your dashboard.",
    },
    {
      name: "Customize prize patterns and points",
      text: "Choose which prize patterns are enabled and set the point values awarded for each.",
    },
    {
      name: "Set the number call interval and player limits",
      text: "Pick how fast numbers are called and set the minimum and maximum number of players.",
    },
    {
      name: "Share the game",
      text: "Send players the shareable link or the 6-digit game code.",
    },
    {
      name: "Start the game",
      text: "Wait in the lobby until enough players have joined, then start the game.",
    },
    {
      name: "Monitor progress and handle claims",
      text: "Watch numbers being called and review player claims as they are verified.",
    },
  ],
});
```

Then add as the first child of the returned `<article>`:

```tsx
<JsonLd data={hostHowTo} />
```

The steps mirror the page's actual `<h2>`/`<h3>` structure — Getting Started, Creating a Game, Customizing Your Game, Sharing Your Game, Managing Gameplay. Structured data that disagrees with the visible page is a spam signal, so keep them in sync if the page changes.

- [ ] **Step 8: Add the HowTo schema to the player guide**

In `src/app/(docs)/docs/player/page.tsx`, add to the imports:

```ts
import { JsonLd } from "@/components/JsonLd";
import { howToSchema } from "@/lib/structured-data";
```

Add this constant below the `metadata` export, before the component:

```ts
const playerHowTo = howToSchema({
  name: "How to play Tambola online",
  description:
    "Join a game, read your ticket, mark called numbers, and claim prizes in online Tambola (Housie).",
  path: "/docs/player",
  steps: [
    {
      name: "Join a game",
      text: "Open the direct link from your host, or enter the 6-digit game code on the join page.",
    },
    {
      name: "Understand your ticket",
      text: "Read your 3x9 ticket grid and learn which number range each column covers.",
    },
    {
      name: "Learn the prize patterns",
      text: "Check which prize patterns the host enabled and what each one requires.",
    },
    {
      name: "Mark numbers as they are called",
      text: "Tap each number on your ticket as the host calls it.",
    },
    {
      name: "Make a claim",
      text: "Claim a pattern as soon as you complete it; the claim is verified automatically.",
    },
  ],
});
```

Then add as the first child of the returned `<article>`:

```tsx
<JsonLd data={playerHowTo} />
```

- [ ] **Step 9: Verify the JSON-LD renders and parses**

Run: `pnpm dev`

```bash
curl -s http://localhost:3100 | grep -o 'application/ld+json' | wc -l
curl -s http://localhost:3000/docs/player | grep -o '"@type":"HowTo"'
```

Expected: `2` from the landing (WebSite + SoftwareApplication), and `"@type":"HowTo"` from the player guide. (`grep -c` counts matching *lines*, not occurrences — the page HTML is a single line, so it would always print `1` regardless of how many `application/ld+json` blocks are present; `grep -o | wc -l` counts occurrences instead.)

Stop the dev server.

- [ ] **Step 10: Run the full suite**

Run: `pnpm test --run && pnpm lint`
Expected: PASS.

- [ ] **Step 11: Commit**

```bash
git add src/components/JsonLd.tsx src/lib/structured-data.ts src/lib/structured-data.test.ts src/app/page.tsx "src/app/(docs)"
git commit -m "feat(seo): add WebSite, SoftwareApplication, and HowTo structured data"
```

---

### Task 8: OpenGraph image

The spec called for a static `opengraph-image.png`. It is implemented instead as `opengraph-image.tsx` using `next/og`, because no image-generation tool is available in this workflow. The result is the same single shared image across all pages — authored as code, so it is editable and reviewable in the diff. Next caches the output; it is not re-rendered per request.

**Files:**
- Create: `src/app/opengraph-image.tsx`

**Interfaces:**
- Consumes: `SITE` from `@/lib/seo` (Task 1).
- Produces: the actual image content, served at `/opengraph-image`. Every route references it explicitly through the `OG_IMAGE` descriptor in `src/lib/seo.ts` (via `buildMetadata`, or directly in the root layout) — not through Next's per-directory file-convention inheritance, which does not reach a segment that exports its own `openGraph` object.

Uses only system-font stacks and inline styles — no font fetching, no external assets, so it cannot fail at build over a network hiccup. Every element carries an explicit `display: "flex"`; Satori (the renderer behind `ImageResponse`) throws on multi-child elements without it.

- [ ] **Step 1: Create the image route**

Create `src/app/opengraph-image.tsx`:

```tsx
import { ImageResponse } from "next/og";
import { SITE } from "@/lib/seo";

export const alt = `${SITE.name} — ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: "-0.04em",
          }}
        >
          {SITE.name}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 40,
            color: "#94a3b8",
          }}
        >
          {SITE.tagline}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 56,
            fontSize: 28,
            color: "#38bdf8",
          }}
        >
          Free · Real-time · No download
        </div>
      </div>
    ),
    size,
  );
}
```

- [ ] **Step 2: Verify the image renders**

Run: `pnpm dev`

```bash
curl -s -o /tmp/og.png -w '%{http_code} %{content_type}\n' http://localhost:3000/opengraph-image
```

Expected: `200 image/png`.

Open `/tmp/og.png` and confirm it reads "Web Tambola" on a dark background, with no clipped text.

- [ ] **Step 3: Verify og:image now appears on pages**

This is the check that proves the Global Constraint held — that `buildMetadata` setting `openGraph.images` explicitly from `OG_IMAGE` puts the image on every route, not just the landing page (which is the only segment the file convention alone would have reached).

```bash
curl -s http://localhost:3000 | grep -i 'og:image'
curl -s http://localhost:3000/docs/host | grep -i 'og:image'
```

Expected: both print an `og:image` meta tag with an absolute URL.

If either prints nothing, `buildMetadata` has lost its `openGraph.images` key — restore it from `OG_IMAGE` rather than relying on the file convention, which does not reach a segment with its own `openGraph` object.

Stop the dev server.

- [ ] **Step 4: Verify the production build**

Run: `NEXT_PUBLIC_SITE_URL=https://example.com pnpm build`
Expected: build succeeds; the output lists `/opengraph-image`, `/robots.txt`, and `/sitemap.xml` as generated routes.

Then confirm the production guard fires:

Run: `pnpm build`
Expected: **build FAILS** with `NEXT_PUBLIC_SITE_URL is not set`. This is the designed behavior, not a regression — the guard exists so a missing domain cannot ship localhost canonicals.

- [ ] **Step 5: Commit**

```bash
git add src/app/opengraph-image.tsx
git commit -m "feat(seo): add shared OpenGraph image via next/og"
```

---

## Post-implementation: launch checklist

Not code. The user does these after the domain is chosen and the site is deployed.

- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real production domain **at build time**, not just in the runtime environment. Next inlines `process.env.NEXT_PUBLIC_*` values at build time — `metadataBase`, every canonical, and every sitemap entry are baked into the prerendered output. A runtime-only value silently does nothing: if an image is built with a staging URL and later promoted to production with the production URL set only in the runtime environment, nothing errors, but every canonical and sitemap entry on the live site still points at staging. Changing the domain requires a rebuild, not a restart. The build fails without the variable set at all, by design.
- [ ] Verify `https://<domain>/robots.txt` and `https://<domain>/sitemap.xml` render with absolute production URLs — not localhost.
- [ ] Submit the sitemap to Google Search Console.
- [ ] Validate the structured data with Google's Rich Results Test.
- [ ] Check the OG image with a social preview debugger before sharing links anywhere.

## Known follow-ups (out of scope)

- Landing copy and docs expansion for the informational keywords — deferred to a separate content spec, per the design.
- The footer reads "© 2024 Tambola Inc." and its Terms/Privacy links point to `#`. Dead links and a stale brand, but fixing them means writing those pages. Content spec.
