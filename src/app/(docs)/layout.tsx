import type { Metadata } from "next";
import { DocsSidebar } from "./_components/DocsSidebar";
import Link from "next/link";
import { MobileSidebar } from "./_components/MobileSidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "./_components/ThemeToggle";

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

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <div className="min-h-screen bg-background">
        {/* Mobile Header with Menu Button */}
        <header className="sticky top-0 z-40 lg:hidden border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="container flex h-14 items-center justify-between px-4">
            <div className="flex items-center">
              <MobileSidebar />
              <Link
                href="/docs"
                className="ml-4 font-semibold text-foreground"
              >
                Tambola Docs
              </Link>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <div className="container mx-auto flex gap-8 py-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-8">
              <div className="flex items-center justify-between mb-4">
                <Link
                  href="/docs"
                  className="font-semibold text-foreground"
                >
                  Tambola Docs
                </Link>
                <ThemeToggle />
              </div>
              <DocsSidebar />
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0 max-w-4xl">{children}</main>
        </div>
      </div>
    </ThemeProvider>
  );
}
