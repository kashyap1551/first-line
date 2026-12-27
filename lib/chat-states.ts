// What the chat says about itself beside the approved replies (Step 120). DRAFT words,
// listed in docs/WORDS-1227.md for the reviewer.

export const CHAT = {
  slow: "Still checking. This is taking longer than usual.",
  offline: "You're offline, so nothing was sent. Your question is still in the box: send it when you're back online.",
  accessEnded: "Your access has ended, so nothing was sent. Copy your question, reload the page and enter the code again.",
  tooMany: "Too many questions are coming in at once, so this one wasn't sent. It's still in the box: try again in a minute.",
  tooLong: "That's longer than 500 characters. Shorten it to send it.",
  notSaved: "Your browser isn't saving this demo. The chat, inbox and bill are lost when you close or reload the page.",
  humanHint: 'Type "human" at any time to reach a person.',
  teamHasEarlier: "The team already has your earlier message.",
  demoOnly: "Demo only",
  teamLink: "See what the team sees",
} as const;

/** The bill page's new words (Step 120). DRAFT. */
export const BILL = {
  month: "Month",
  toPay: "To pay so far",
  billed: "Billed chats",
  billedHint: "The customer clicked Yes on these. They are all that FirstLine bills.",
  handedOver: "Handed over, not billed",
  handedOverHint: "These went to a person. They cost nothing.",
} as const;
