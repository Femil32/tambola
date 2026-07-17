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
