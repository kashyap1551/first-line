// Step 124: the chat about a visitor's own articles says the same things as the demo's chat,
// without the invented company's name, office hours or security steps. Only lines that code
// writes are swapped, by their exact words: the AI's answers and the quotes are left alone.
// The new words are DRAFT.

import { demoNote, WORDING, type BotReply } from "./chat-messages";
import { CLARIFY_OPTIONS } from "./clarify";
import type { ChatEvent } from "./chat-store";
import type { Article } from "./content";
import { reference } from "./handover-info";
import { openerReply } from "./openers";
import { search } from "./search";
import { smallTalk } from "./smalltalk";

const TEAM = "I've passed your question to the team.";

const LINES = new Map<string, string>([
  [WORDING.handover, TEAM],
  [WORDING.afterNo, `Sorry about that. ${TEAM}`],
  [WORDING.languageNotSupported, `I can only answer in English for now. ${TEAM}`],
  [WORDING.declined, "I can only help with questions about these articles. Want me to pass this to the team?"],
  [WORDING.fromHelpCentre, "From your articles:"],
  // Either of these: what the visitor's own customer could do while waiting is not known here.
  [WORDING.urgentLostAccess, "This looks urgent, so the team will see it first."],
  [WORDING.urgentSecurity, "This looks urgent, so the team will see it first."],
  [demoNote("answered"), demoNote("answered").replace("Tallyfox is billed", "The company is billed")],
  [demoNote("declined"), "Off-topic: not about these articles, so the AI declined. Not billed."],
  [smallTalk("hello")!, "I'm here to help. What would you like to know?"],
  [
    openerReply("are you a bot")!,
    'I\'m an AI assistant, not a person. I answer from your articles and pass the rest to the team. Type "human" at any time to reach them.',
  ],
  [openerReply("i need help")!, "Of course. Tell me in a sentence what you were trying to do and what happened."],
  [
    openerReply("who can see this")!,
    "This chat and your articles stay in this browser tab, not on our server. Questions that go to the AI are sent to an AI service with the articles picked for them, and that service may keep them for a while.",
  ],
  [openerReply("and that")!, "Which part do you mean? Say it in a few words."],
]);

export const ownLine = (text: string) => LINES.get(text) ?? text;

export function ownReply(reply: BotReply): BotReply {
  const said = <T extends { text: string; note?: string } | undefined>(part: T): T =>
    part && ({ ...part, text: ownLine(part.text), ...(part.note ? { note: ownLine(part.note) } : {}) } as T);
  return {
    ...reply,
    text: ownLine(reply.text),
    ...(reply.after ? { after: ownLine(reply.after) } : {}),
    ...(reply.note ? { note: ownLine(reply.note) } : {}),
    ...(reply.offer ? { offer: said(reply.offer) } : {}),
    ...(reply.followUp ? { followUp: said(reply.followUp) } : {}),
    ...(reply.passed ? { passed: said(reply.passed) } : {}),
    ...(reply.evidence ? { evidence: { ...reply.evidence, label: ownLine(reply.evidence.label) } } : {}),
  };
}

/** A reference, and no day to expect a reply by: nobody here knows the team's hours. */
export const ownFacts = (event: ChatEvent) => `Reference ${reference(event.id)}.`;

/** A reply about the visitor's articles, finished in the browser, which alone has all of them. */
export function finishOwnEvent(event: ChatEvent, articles: Article[]): ChatEvent {
  const done = { ...event };
  delete done.safety_steps;
  if (done.outcome !== "clarify") return done;
  return { ...done, article_ids: search(done.question, articles).slice(0, CLARIFY_OPTIONS).map((r) => r.id) };
}
