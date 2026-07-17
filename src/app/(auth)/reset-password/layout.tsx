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
