import type { Metadata } from "next";
import { JoinForm } from "./_components/JoinForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Join a Tambola Game",
  description:
    "Enter a 6-digit game code to join a Tambola (Housie) game with friends and family. No account needed to play.",
  path: "/join",
});

export default function JoinPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Join a Game
          </h1>
          <p className="text-muted-foreground">
            Enter the 6-character code shared by your host
          </p>
        </div>
        <JoinForm />
      </div>
    </div>
  );
}
