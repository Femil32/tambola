import type { Metadata } from "next";

// Covers every route under /game — lobby, play, and results — at one point.
// Next does not inherit a page's metadata into sibling or child page segments,
// only a layout's, so per-page exports would leave new routes uncovered.
// No canonical here: /game is not a real route, and a canonical on a noindexed
// page would only become a live wrong-URL bug if the flag were ever flipped.
export const metadata: Metadata = {
  title: "Game",
  robots: { index: false, follow: false },
};

export default function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
