// Step 131: "what would this cost me a month?" for a visitor's own bill. Plain code: the
// visitor's two numbers and the price per confirmed answer. No AI, nothing stored or sent.

/** Null when either number isn't a whole number in range. */
export function monthlyCost(questions: string, share: string, priceCents: number): { solved: number; cents: number } | null {
  if (!/^\d{1,7}$/.test(questions.trim()) || !/^\d{1,3}$/.test(share.trim()) || Number(share) > 100) return null;
  const solved = Math.round((Number(questions) * Number(share)) / 100);
  return { solved, cents: solved * priceCents };
}
