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
