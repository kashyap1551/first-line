// The words on /insights (Step 93). New wording, approved by the reviewer on 15 Dec (Step 95, answers to the overnight report).

import { WAITING } from "./status-label";

export const INSIGHTS = {
  title: "Insights",
  subtitle: "Tallyfox (fictional) · demo data",
  demoNote:
    "The questions and replies come from the test run of 10 December. The days and the Yes/No clicks are invented for the demo. Greetings and one-word messages are not counted.",
  funnel: {
    heading: "From question to confirmed",
    hint: "Percentages are shares of the questions asked.",
    asked: "Asked",
    answered: "Answered",
    confirmed: "Customer confirmed Yes",
    handedOver: "Handed over",
    unverified: WAITING,
    offTopic: (n: number) => `${n} off-topic questions were turned away.`,
  },
  topics: {
    heading: "Top topics",
    how: "A small AI model picked one topic for each question and copied the words that made it pick. Code checked and counted them.",
    notRun: "Topics are picked by a small AI model in a separate run. It has not run yet.",
    unlabelled: "Not labelled",
    each: "See each question and its topic",
  },
  reasons: { heading: "Why chats went to a person", reason: "Reason", total: "Total" },
  gaps: {
    heading: "Gaps in the help articles",
    intro: "Questions that went to a person because the AI found no help article that answers them. Code groups the ones about the same thing.",
    none: "No gaps.",
    group: (n: number, questions: number) => `Gap ${n} · ${questions} question${questions === 1 ? "" : "s"}`,
    closest: "Closest article",
    noArticle: "none found",
    noDraft: "No draft yet.",
    draft: "Draft, needs approval",
    draftNote: "Written by AI from the help articles. Nothing is published: a person has to check it, complete it and add it.",
    source: "Source",
    fillIn: "To fill in before publishing",
    removed: (n: number) => `${n} sentence${n === 1 ? "" : "s"} left out: the source could not be checked.`,
    doubt: (words: string | null) => `Please check: this may say more than its source${words ? ` (${words})` : ""}.`,
  },
  wrong: {
    button: "This is wrong",
    field: "What is wrong?",
    save: "Save note",
    cancel: "Cancel",
    saved: "Your note, kept in this browser only:",
    edit: "Edit note",
    remove: "Remove note",
  },
} as const;
