import type { Metadata } from "next";
import { INBOX_REPLY } from "@/lib/chat-states";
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
      {/* A full screen tall, so the footer starts below it and doesn't jump when the tickets arrive. */}
      <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{INBOX.title}</h1>
        <p className="mt-1 text-sm text-ink-2">{INBOX.subtitle}</p>
        {/* In the page itself, so it is there before the tickets are read from the browser. */}
        <p className="mt-2 mb-6 max-w-2xl text-sm text-ink-2">{INBOX_REPLY.about}</p>
        <TeamInbox />
      </main>
      <SiteFooter />
    </div>
  );
}
