import type { Metadata } from "next";
import { Suspense } from "react";
import { GATE } from "@/lib/site-copy";
import { AccessGate } from "./gate-view";

// The access gate (owner decision 30 Nov, Step 37). proxy.ts shows this page in
// place of any gated page; it reads the request, so it is rendered per request.

export const metadata: Metadata = {
  title: GATE.title,
};

export default function AccessPage({ searchParams }: PageProps<"/access">) {
  return (
    <Suspense fallback={null}>
      <AccessGate searchParams={searchParams} />
    </Suspense>
  );
}
