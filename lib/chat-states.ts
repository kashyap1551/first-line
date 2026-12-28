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
  fromRecordNote: "Read from this chat's own record by code, no AI. Nothing new was sent to the team or billed.",
  withUrgent: "The team has this with your urgent message.",
  replyComesHere: "The team's reply will appear here, in this chat.",
  teamName: "Tallyfox team",
  sorry: "I'm sorry, that's frustrating.",
  teamHasEarlier: "The team already has your earlier message.",
  demoOnly: "Demo only",
  teamLink: "See what the team sees",
} as const;

/** The bill page's new words (Step 120). DRAFT. */
/** The reply box in the team's inbox (Step 122). */
/** Under an urgent reply (second walk of 27 Dec). */
export const URGENT = {
  resetWarning: "If your email address was changed, a password reset link may go to the new address.",
  stays: "It stays in this browser if you close the page. No email is sent.",
  nothingMore: "I can't do anything more from here: the team has to act.",
  stepsStand: "The two steps above are still what you can do yourself.",
} as const;

export const INBOX_TAKEN = {
  label: "Who has it",
  nobody: "Nobody yet",
  hint: "Saved in this browser only.",
  /** The line above the list. */
  count: (n: number) =>
    n === 0
      ? "Every open ticket has someone."
      : n === 1
        ? "1 open ticket has nobody yet."
        : `${n} open tickets have nobody yet.`,
  /** What the customer sees. */
  customer: "A person on the team has taken this.",
} as const;

export const INBOX_REPLY = {
  label: "Reply to the customer",
  hint: "It appears in their chat in this browser. Nothing is sent.",
  send: "Send reply",
  about:
    "Each handover shows why FirstLine passed it on, what was said around it and the day a reply is due. Write back here, and the customer sees your words in their chat. Mark it done when the matter is finished. The demo keeps no name or email, so a ticket shows what was written, not who wrote it.",
} as const;

export const BILL = {
  about:
    "A chat is billed only when the customer chooses Yes under an answer. A handover is never billed, and an answer nobody reacted to is shown as waiting for a Yes or No, not charged. The chats are listed below, so each figure can be checked by hand.",
  month: "Month",
  toPay: "To pay so far",
  billed: "Billed chats",
  billedHint: "The customer clicked Yes on these. They are all that FirstLine bills.",
  handedOver: "Handed over, not billed",
  handedOverHint: "These went to a person. They cost nothing.",
} as const;

/** What clearing takes away, and what to do when someone asks to have their data deleted. */
export const DATA_NOTES = {
  cleared: "This chat was cleared.",
  clearTakes: "This removes the chat, the team's tickets, the bill and your notes from this browser.",
  removeYourself: 'To remove what this browser holds, press "Clear this chat" under the chat.',
} as const;

export const asksToDelete = (question: string) => /\b(delete|erase|remove)\b.*\b(data|information)\b/i.test(question);
