// Step 128: whose tickets and bill "Team inbox" and "Billing" show while own articles are
// switched on. Once the visitor has articles or tickets of their own in this tab, theirs;
// the demo's stay one press away.

export type Whose = "own" | "demo";

/**
 * `asked` is the address's "of". The address is the only place the choice is kept: Next keeps a
 * page that was left, so a remembered press would outlive the link that asks for the demo's.
 */
export function whose(hasOwn: boolean, asked: string | null): Whose {
  return hasOwn && asked !== "demo" ? "own" : "demo";
}
