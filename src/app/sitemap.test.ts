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
