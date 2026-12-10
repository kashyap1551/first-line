// Which handovers are urgent, and what the customer can do while waiting. Code
// only (owner decision 7 Dec, Step 80): no AI decides this.

/** A21's two safety steps, word for word (tests check they are whole sentences of A21). */
export const A21_STEPS = [
  'If you forgot your password, click "Forgot password" on the sign-in page.',
  "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.",
] as const;

/**
 * topics: every hard rule the question matched, or the AI's topic label.
 * Lost two-factor access: urgent, without the steps, even when a security word
 * matched too (the steps don't help someone who can't sign in).
 * Security: urgent, with both steps. Everything else: not urgent.
 */
export function urgency(topics: readonly string[]): { urgent?: true; safety_steps?: string[] } {
  if (topics.includes("account_recovery")) return { urgent: true };
  if (topics.includes("security")) return { urgent: true, safety_steps: [...A21_STEPS] };
  return {};
}
