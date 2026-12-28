import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ownArticlesOn } from "@/lib/own-setting";
import { INBOX_REPLY } from "@/lib/chat-states";
import { OWN } from "@/lib/own-copy";
import { INBOX } from "@/lib/team-inbox";
import { useOwnArticlesOn } from "../components/own-on";
import { SiteNav } from "../components/site-nav";
import { SiteFooter } from "../components/site-footer";
import { WhoseRecord } from "../components/whose-record";
import { TeamInbox } from "./team-inbox";

/** While own articles are on, the page may show the visitor's, so its description names no company. */
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { title: "Support team inbox · FirstLine demo", description: ownArticlesOn(process.env.OWN_ARTICLES_ENABLED) ? OWN.inboxAbout : INBOX.subtitle };
}

/** The line under the title, what a handover shows, and the tickets. */
function Inbox({ subtitle, about = INBOX_REPLY.about }: { subtitle: string; about?: string }) {
  return (
    <>
      <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
      {/* In the page itself, so it is there before the tickets are read from the browser. */}
      <p className="mt-2 mb-6 max-w-2xl text-sm text-ink-2">{about}</p>
      <TeamInbox />
    </>
  );
}

export default function TeamPage() {
  const ownOn = useOwnArticlesOn();
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/team" />
      {/* A full screen tall, so the footer starts below it and doesn't jump when the tickets arrive. */}
      <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{INBOX.title}</h1>
        {ownOn ? (
          <Suspense fallback={<p className="mt-1 text-sm text-ink-2">{OWN.loading}</p>}>
            <WhoseRecord demo={<Inbox subtitle={INBOX.subtitle} />} own={<Inbox subtitle={OWN.inboxSubtitle} about={OWN.inboxAboutLong} />} />
          </Suspense>
        ) : (
          <Inbox subtitle={INBOX.subtitle} />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
