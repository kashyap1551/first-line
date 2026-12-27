// The words of the guided try (Step 121). DRAFT, listed in docs/WORDS-1227.md.

export const TRY = {
  door: "Try it without a code",
  doorText: "Press an invented customer's questions and watch the team's inbox and the bill.",
  title: "Try FirstLine without a code",
  intro:
    "Tallyfox is an invented company. Press a question as its customer. The answers were saved from a test run; no AI runs here, there is nowhere to type, and nothing is stored.",
  back: "Back to FirstLine",
  choose: "Choose a question",
  start: "Press a question below. You are the customer.",
  allAsked: "That was all of them.",
  again: "Start again",
  locked: "That page needs the access code.",
  lockedLink: "Try it without a code instead",
  left: (n: number) => (n === 1 ? "1 question to press" : `${n} questions to press`),
  toChoices: "Back to the questions",
  difference: "Leave an answer without Yes or No, and the two bills differ.",
  inbox: "Team inbox",
  inboxEmpty: "Nothing for the team yet.",
  bill: "The bill",
  billRule: "It changes only when you press Yes under an answer.",
} as const;
