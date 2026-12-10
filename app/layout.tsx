import type { Metadata } from "next";
import { connection } from "next/server";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import { SITE_METADATA } from "@/lib/site-metadata";
import "./globals.css";

// Instrument Sans for everything; Geist Mono only for quotes' article ids, prices and counts (Step 87).
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = SITE_METADATA;

// Every page renders per request (Step 43), so Next.js can stamp the request's
// Content Security Policy nonce on its scripts: a page built ahead of time has no
// request, so its scripts would carry no nonce and the policy would block them
// (Next.js CSP guide). `instant = false` allows the root layout to wait for the
// request (Cache Components); `connection()` makes it wait.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
