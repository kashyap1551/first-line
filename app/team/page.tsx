import type { Metadata } from "next";
import { INBOX } from "@/lib/team-inbox";
import { SiteNav } from "../components/site-nav";
import { SiteFooter } from "../components/site-footer";
import { TeamInbox } from "./team-inbox";

export const metadata: Metadata = {
  title: "Support team inbox · FirstLine demo",
  description: INBOX.subtitle,
};

export default function TeamPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/team" />
      {/* Tall enough that the footer doesn't jump when the tickets arrive (Step 120). */}
      <main className="mx-auto min-h-[75vh] w-full max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{INBOX.title}</h1>
        <p className="mt-1 mb-6 text-sm text-ink-2">{INBOX.subtitle}</p>
        <TeamInbox />
      </main>
      <SiteFooter />
    </div>
  );
}
