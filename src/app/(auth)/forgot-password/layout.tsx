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
