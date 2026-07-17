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
