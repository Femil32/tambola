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
