// Step 124: the words of "Try it with your own articles". All DRAFT (docs/WORDS-1228.md):
// written by the builder (an AI), not yet read by the reviewer or approved by the owner.

export const OWN = {
  nav: "Your articles",
  title: "Try it with your own articles",
  intro: "Paste your own help texts and ask them questions, to see how FirstLine does with your words instead of the invented company's.",
  /** What happens to the text, said before anything can be pasted: the short of it (Step 129). */
  privacy:
    "Your text stays in this tab of your browser and is gone when you close the tab. With a question, the few articles picked for it go on to an AI service, which may keep them for a while; our server doesn't save or log them.",
  more: "More about your text",
  privacyMore:
    "If your browser reopens a closed tab, the text can come back: \"Remove everything\" deletes it for good. The articles picked for a question go to our server and on to Anthropic, or Groq as a backup.",
  noSecrets: "Don't paste anything personal or secret.",
  always: "Refunds, account security, personal data and legal matters always go to a person, whatever your articles say.",

  addTitle: "1. Add your articles",
  limits: "Up to 20 articles and 40,000 characters in all. One article longer than 4,000 characters is split into parts.",
  pasteLabel: "Paste your help text",
  pasteHint: "Headings, or a question on its own line, split it into articles.",
  add: "Add these",
  files: "Or choose files (.txt, .md, .csv)",
  filesHint: "In a .csv file, one row is one article: a title column and a text column.",
  example: "Use an example",
  exampleHint: "Eight short articles of Fernwick Bikes, an invented bike shop.",
  used: (characters: number, articles: number) =>
    `${characters.toLocaleString("en-GB")} of 40,000 characters and ${articles} of 20 articles used.`,
  inBox: (characters: number) => `The text in the box has ${characters.toLocaleString("en-GB")} characters.`,
  tooMuch: "That is more than there is room for: whole articles that don't fit will be left out, and named.",
  added: (n: number) => (n === 0 ? "Nothing was added." : n === 1 ? "1 article added." : `${n} articles added.`),
  goAsk: "Ask your questions",

  listTitle: "2. Check your articles",
  listHint: "Open one to rename or correct it. List markers and Markdown bold or links are taken out, so that quotes read cleanly.",
  listEmpty: "No articles yet. Paste a text, choose a file or use the example.",
  titleLabel: "Title",
  bodyLabel: "Text",
  characters: (n: number) => `${n.toLocaleString("en-GB")} characters`,
  save: "Save changes",
  saved: "Saved.",
  remove: "Remove",
  removeNamed: (title: string) => `Remove "${title}"`,
  removeAll: "Remove everything",
  removeAllAsk: "This removes the articles, the chat, the tickets and the bill on this page. Are you sure?",
  removeAllYes: "Yes, remove everything",
  cancel: "Cancel",
  needTitle: "Give the article a title of up to 120 characters.",
  needBody: "The text must be between 1 and 4,000 characters.",
  noRoom: (over: number) => `That is ${over.toLocaleString("en-GB")} characters more than the 40,000 in all.`,
  notKept: "Your browser isn't saving this page: the articles are lost if you reload it.",

  askTitle: "3. Ask, as your customer would",
  chatHeader: "Your support · AI assistant",
  chatNotice: "Real AI answers from your articles only, in English for now. Don't type personal information.",
  chatPlaceholder: "Ask a question about your articles",
  chatHint: "Ask something your articles should answer, then something they don't.",
  chatBlocked: "Add an article first.",
  teamName: "Team",
  stays: "It stays in this tab until you close it. No email is sent.",
  clearTakes: "This removes the chat, the tickets and the bill on this page. Your articles stay.",
  removeYourself: 'To remove your articles too, press "Remove everything".',
  removed: "Removed from this browser: your articles, chat, tickets and bill.",
  switchedOff: "This try-out has been switched off, so nothing was sent.",

  teamTitle: "What reaches your team",
  teamEmpty: "Nothing yet. Ask something your articles don't cover, or ask for a person.",
  billTitle: "What you would pay",
  billEmpty: "Nothing is billed yet. Ask a question above and choose Yes under the answer.",

  // Step 128, DRAFT: the menu's "Team inbox" and "Billing".
  loading: "Loading…",
  showing: "Showing",
  yours: "Your company",
  theirs: "The demo company",
  inboxSubtitle: "Your company · questions about your articles that went to a person, from this browser tab",
  billingSubtitle: "Your company · from the questions asked about your articles in this browser tab",
  inboxAbout: "Questions FirstLine handed to a person.",
  billAbout: "The bill, worked out from the questions.",
  billEmptyBefore: 'Nothing is billed yet. Ask a question on "',
  billEmptyAfter: '" and choose Yes under the answer.',

  // Step 129, DRAFT.
  billLink: "See what you would pay",
  quoted: "The answer quoted:",
  back: "Back to the answer",
  gone: (title: string) => `"${title}" removed.`,
  undo: "Undo",

  // Step 131, DRAFT.
  english: "For now your articles and your customers' questions need to be in English.",
  german: "This looks like German. For now FirstLine only answers in English, from articles in English.",
  inboxAboutLong:
    "Each handover shows why FirstLine passed it on and what was said around it. Write back here, and the customer sees your words in their chat. Mark it done when the matter is finished. No name or email is kept, so a ticket shows what was written, not who wrote it.",
  costTitle: "What a month could cost",
  costQuestions: "Customer questions in a month",
  costShare: "Confirmed as solved (%)",
  costResult: (solved: number, price: string, total: string) => `${solved.toLocaleString("en-GB")} solved × ${price} = ${total} a month`,
  costNote:
    "The two numbers are examples: put in yours. Only answers your customer confirms are counted, at the price above. That price is our assumption to test; nothing here is for sale.",
  costBad: "Enter whole numbers: up to 9,999,999 questions, and a share from 0 to 100.",
} as const;
