import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { hasAccess } from "@/lib/access";
import { GATE } from "@/lib/site-copy";
import { AccessGate } from "./gate-view";
import { SHARE } from "../share-metadata";

// The access gate (owner decision 30 Nov, Step 37). proxy.ts shows this page in
// place of any gated page; it reads the request, so it is rendered per request.

export const metadata: Metadata = {
  ...SHARE,
  title: GATE.title,
};

/** This page opens with or without the code, so it asks which it is: with the code it shows the site's menu (Step 112). */
async function Gate({ searchParams }: Pick<PageProps<"/access">, "searchParams">) {
  const signedIn = hasAccess((await headers()).get("cookie"), process.env.DEMO_ACCESS_CODE);
  return <AccessGate searchParams={searchParams} signedIn={signedIn} />;
}

export default function AccessPage({ searchParams }: PageProps<"/access">) {
  return (
    <Suspense fallback={null}>
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}
