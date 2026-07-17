import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { ROUTES } from "@/lib/seo";

const APP_DIR = path.join(process.cwd(), "src", "app");

/**
 * Every existing SEO test asserts against the ROUTES/DISALLOWED_PATHS
 * tables in src/lib/seo.ts — nothing asserts anything about the
 * filesystem. That asymmetry is exactly how /game/[gameId]/play and
 * /game/[gameId]/results shipped with no robots directive: each task
 * reviewed the files it touched, and nobody owned the files nobody
 * touched.
 *
 * This test walks the real page files and requires every one of them
 * to have a verdict: either it's a deliberately indexable route listed
 * in ROUTES, or it's noindex-covered by its own metadata export or a
 * layout.tsx above it.
 */

function walkPageFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkPageFiles(fullPath));
    } else if (entry.isFile() && entry.name === "page.tsx") {
      results.push(fullPath);
    }
  }

  return results;
}

function filePathToRoute(pageFilePath: string): string {
  const relativeDir = path
    .relative(APP_DIR, path.dirname(pageFilePath))
    .split(path.sep)
    .filter(Boolean);

  const segments = relativeDir.filter(
    (segment) => !(segment.startsWith("(") && segment.endsWith(")")),
  );

  return segments.length === 0 ? "/" : `/${segments.join("/")}`;
}

function containsNoIndexDirective(fileContents: string): boolean {
  return (
    fileContents.includes("noIndex: true") ||
    fileContents.includes("index: false")
  );
}

function isNoIndexCovered(pageFilePath: string): boolean {
  const ownContents = fs.readFileSync(pageFilePath, "utf8");
  if (containsNoIndexDirective(ownContents)) {
    return true;
  }

  let currentDir = path.dirname(pageFilePath);

  // Walk up from the page's own directory to src/app, checking only
  // layout.tsx at each level (the page.tsx at each level was already
  // checked above, and only the page's own page.tsx counts — a
  // sibling/ancestor page.tsx's metadata does not apply to this route).
  while (true) {
    const layoutPath = path.join(currentDir, "layout.tsx");
    if (fs.existsSync(layoutPath)) {
      const layoutContents = fs.readFileSync(layoutPath, "utf8");
      if (containsNoIndexDirective(layoutContents)) {
        return true;
      }
    }

    if (currentDir === APP_DIR) {
      break;
    }
    currentDir = path.dirname(currentDir);
  }

  return false;
}

describe("route coverage", () => {
  const pageFiles = walkPageFiles(APP_DIR);
  const routePaths = new Set(ROUTES.map((route) => route.path));

  it("finds at least one page file (sanity check the walk itself)", () => {
    expect(pageFiles.length).toBeGreaterThan(0);
  });

  it.each(pageFiles.map((file) => [filePathToRoute(file), file] as const))(
    "%s has a verdict: indexable in ROUTES, or noindex-covered",
    (route, pageFilePath) => {
      const isDynamic = route.includes("[");
      const isListedIndexable = !isDynamic && routePaths.has(route);
      const isCovered = isNoIndexCovered(pageFilePath);

      const relativePath = path.relative(process.cwd(), pageFilePath);

      expect(
        isListedIndexable || isCovered,
        `${relativePath} (route ${route}) has no SEO verdict: it is not ` +
          `listed in ROUTES and is not noindex-covered by its own metadata ` +
          `or a layout.tsx above it. Either add it to ROUTES in src/lib/seo.ts ` +
          `(if it should be indexed) or give it/its layout a noIndex: true ` +
          `(or robots: { index: false }) metadata export.`,
      ).toBe(true);
    },
  );
});
