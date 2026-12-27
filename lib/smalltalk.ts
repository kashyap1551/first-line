// Small talk, answered by code (Step 81, owner decision 8 Dec): no AI call, no
// ticket, no bill. A message counts only when every word of it is on this list of
// general small talk (not taken from the eval cases).
// Step 95 (15 Dec, Chinmay): waiting and pausing messages ("wait", "one moment",
// "hold on", "give me a minute", "brb", "can you wait for some time") get a short
// friendly reply too, in English and German, and German thanks and acknowledgements
// ("danke", "alles klar") are small talk. Before, "can you wait for some time" went to the
// AI, was judged off-topic and offered "Pass to the team".

import { isShort } from "./clarify";
import { openerReply } from "./openers";
import { matchRule } from "./rules";

/**
 * Replies approved by Chinmay on 8 Dec; change them only with his approval. Since Step 115 a greeting, "how are
 * you" and thanks share one reply: Chinmay's brief, approved by the reviewer (an AI), at his request, 17 Dec 2026.
 */
const REPLIES = {
  wait: "Sure, take your time. Ask whenever you're ready.", // Chinmay's wording, 15 Dec (Step 95)
  goodbye: "Bye! If anything else comes up, just ask here.",
  thanks: "I'm here to help with Tallyfox. What would you like to know?",
  greeting: "I'm here to help with Tallyfox. What would you like to know?",
  acknowledgement: "Great. Anything else I can help with?",
} as const;
type Kind = keyof typeof REPLIES;

/** When a message mixes kinds ("ok, thanks, bye"), the first of these answers. Waiting comes first: whoever says "brb" is coming back. */
const ORDER: readonly Kind[] = ["wait", "goodbye", "thanks", "greeting", "acknowledgement"];

const GREETINGS = ["hi", "hello", "hey", "morning", "good morning", "good day", "good afternoon", "good evening"];
const THANKS = ["thanks", "thank you", "thx", "cheers", "much appreciated"];
/** Only together with one of THANKS. */
const THANKS_EXTRAS = ["so much", "a lot", "very much", "again", "that helped", "that works", "for your help", "for the help"];
const ACKNOWLEDGEMENTS = ["ok", "okay", "great", "perfect", "got it", "sounds good"];
const GOODBYES = ["bye", "goodbye", "see you", "have a nice day"];

// German (Step 95). The same replies as in English: the site speaks English.
const THANKS_DE = [
  "danke",
  "danke schön",
  "dankeschön",
  "danke sehr",
  "danke dir",
  "danke euch",
  "danke ihnen",
  "vielen dank",
  "vielen herzlichen dank",
  "besten dank",
  "herzlichen dank",
  "tausend dank",
];
/** Only together with one of THANKS (and THANKS_DE). */
const THANKS_EXTRAS_DE = ["für die hilfe", "für deine hilfe", "für ihre hilfe", "für eure hilfe", "sehr", "schön", "vielmals", "nochmal", "nochmals", "dir", "euch", "ihnen"];
const ACKNOWLEDGEMENTS_DE = ["alles klar", "verstanden", "ist klar", "super", "perfekt", "prima", "toll", "in ordnung", "passt", "klingt gut"];

// Waiting and pausing (Step 95). Written as parts that are combined, so that "can you wait", "could you
// please hold on for a minute" and "wait a sec please" are all covered; nothing else is added to
// the words: a message with any other word in it is a real message and goes the normal way.
const join = (...parts: string[]) => parts.filter((part) => part !== "").join(" ");
const combine = (...columns: string[][]) =>
  columns.reduce<string[]>((rows, column) => rows.flatMap((row) => column.map((cell) => join(row, cell))), [""]);

// "How are you" and the like (Step 115) are a greeting. An apostrophe is read as a space, so "how's" is "how s".
const HOW_ARE_YOU = [
  ...combine(
    ["how are you", "how are you doing", "how are u", "how r u", "how you doing", "how have you been", "how are things", "how is it going", "how s it going", "hows it going", "how is everything", "how s everything", "hows everything"],
    ["", "today"],
  ),
  ...combine(["how is your day", "how s your day", "hows your day"], ["", "going"]),
  "what s up",
  "whats up",
  "sup",
];

const TIMES = ["a moment", "a minute", "a second", "a sec", "a bit", "a while", "some time"];
const WAIT_LEADS = ["", "please", "can you", "could you", "can you please", "could you please"];
const WAIT_TAILS = ["", "for me", ...TIMES, ...TIMES.map((time) => `for ${time}`)];
const WAIT_EN = [
  ...combine(WAIT_LEADS, ["wait", "hold on", "hang on"], WAIT_TAILS, ["", "please"]),
  ...combine(["one moment", "one minute", "one second", "one sec", "just a moment", "just a minute", "just a second", "just a sec"], ["", "please"]),
  ...combine(WAIT_LEADS, ["give me"], [...TIMES, "a little time", "a little while"], ["", "please"]),
  "brb",
  "be right back",
  "i will be right back",
  "i ll be right back",
  "ill be right back",
  "back soon",
  "bear with me",
  "let me think",
];

const WAIT_ADVERBS = ["", "kurz", "mal", "mal kurz", "bitte", "einen moment", "einen augenblick", "eine minute", "eine sekunde", "ein bisschen", "ein wenig", "etwas"];
const WAIT_DE = [
  // "kannst du kurz warten", "könnten sie bitte einen moment warten"
  ...combine(["kannst du", "kannst du bitte", "könntest du", "könntest du bitte", "können sie", "können sie bitte", "könnten sie", "könnten sie bitte"], WAIT_ADVERBS, ["warten"]),
  // "warte mal kurz", "bitte warten sie", "warten sie einen moment"
  ...combine(["", "bitte"], ["warte", "warten", "warten sie"], WAIT_ADVERBS),
  // "einen moment bitte", "moment mal", "eine sekunde"
  ...combine(
    ["moment", "moment mal", "einen moment", "einen moment mal", "einen kleinen moment", "kleinen moment", "einen kurzen moment", "einen augenblick", "augenblick", "eine sekunde", "sekunde", "eine minute", "ganz kurz"],
    ["", "bitte"],
  ),
  // "gib mir eine minute", "geben sie mir bitte einen moment"
  ...combine(
    ["gib mir", "gib mir bitte", "gebt mir", "geben sie mir", "geben sie mir bitte"],
    ["einen moment", "einen augenblick", "einen kleinen moment", "eine minute", "eine sekunde", "etwas zeit", "kurz zeit", "ein bisschen zeit", "ein wenig zeit", "kurz"],
    ["", "bitte"],
  ),
  "bin gleich zurück",
  "bin gleich wieder da",
  "bin gleich wieder zurück",
  "bin sofort zurück",
  "ich bin gleich zurück",
  "ich bin gleich wieder da",
  "ich bin sofort zurück",
  "komme gleich wieder",
  "ich komme gleich wieder",
];

// German umlauts and ß are written out (ö is oe), in the phrases and in the message, so that
// "koennen sie warten" and "können sie warten" are the same, and so is a letter typed as
// o plus a combining dots mark.
const fold = (text: string) => text.normalize("NFC").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

const as = (kind: Kind | "extra", phrases: string[]) => [...new Set(phrases)].map((phrase) => ({ phrase: fold(phrase), kind }));
// A greeting or a thanks word may be followed by "there" or "team" (thanks: Step 81b);
// the longer form is tried first.
const addressed = (phrases: string[]) => phrases.flatMap((p) => [`${p} there`, `${p} team`, p]);
const PHRASES = [
  ...as("wait", [...WAIT_EN, ...WAIT_DE]),
  ...as("greeting", [...addressed(GREETINGS), ...HOW_ARE_YOU]),
  ...as("thanks", addressed([...THANKS, ...THANKS_DE])),
  ...as("extra", [...THANKS_EXTRAS, ...THANKS_EXTRAS_DE]),
  ...as("acknowledgement", [...ACKNOWLEDGEMENTS, ...ACKNOWLEDGEMENTS_DE]),
  ...as("goodbye", GOODBYES),
];

// Punctuation and emoji (with skin tones, flags and joiners). Digits and other letters stay.
const IGNORED = /[\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{200D}\u{20E3}\u{FE0E}\u{FE0F}]/gu;

/** The phrases grouped by their first word, the longest first, so that a long message is not compared with every phrase. */
function indexed<P extends { phrase: string }>(list: readonly P[]): Map<string, P[]> {
  const byFirstWord = new Map<string, P[]>();
  for (const entry of [...list].sort((a, b) => b.phrase.length - a.phrase.length)) {
    const first = entry.phrase.split(" ")[0]!;
    byFirstWord.set(first, [...(byFirstWord.get(first) ?? []), entry]);
  }
  return byFirstWord;
}

const PHRASE_INDEX = indexed(PHRASES);

/** The message as listed phrases, one after another; null if anything else is in it. */
function phrasesIn<P extends { phrase: string }>(message: string, list: ReadonlyMap<string, readonly P[]>): P[] | null {
  let rest = fold(message.toLowerCase()).replace(IGNORED, " ").replace(/\s+/g, " ").trim();
  const found: P[] = [];
  while (rest !== "") {
    const candidates = list.get(rest.split(" ")[0]!) ?? [];
    const match = candidates.find(({ phrase }) => rest === phrase || rest.startsWith(`${phrase} `));
    if (!match) return null;
    found.push(match);
    rest = rest.slice(match.phrase.length).trimStart();
  }
  return found;
}

// A yes to the off-topic offer (Step 81b; Chinmay's list). "yes please" before "yes".
const YES = indexed(["ok", "okay", "yes please", "yes", "sure", "please do", "go ahead"].map((phrase) => ({ phrase })));

/** Whether the whole message is only a yes. */
export const isYes = (message: string) => (phrasesIn(message, YES)?.length ?? 0) > 0;

/** The reply if the whole message is small talk, otherwise null. */
export function smallTalk(message: string): string | null {
  const phrases = phrasesIn(message, PHRASE_INDEX);
  if (!phrases) return null;
  const found = new Set(phrases.map((p) => p.kind));
  if (found.has("extra") && !found.has("thanks")) return null;
  const kind = ORDER.find((k) => found.has(k));
  return kind ? REPLIES[kind] : null;
}

/** Whether answering takes an AI call: no hard rule, small talk or "Did you mean" (the eval's wait and cost). */
export const needsAi = (question: string, history: readonly { answered: boolean }[] = []) =>
  matchRule(question) === null &&
  smallTalk(question) === null &&
  openerReply(question, { followsAnswer: history.some((turn) => turn.answered) }) === null &&
  (!isShort(question) || history.some((turn) => turn.answered));

/** The chat's last question that isn't small talk: the search counts it as one more part (Step 84). */
export const previousQuestion = (history: readonly { question: string }[]) =>
  [...history].reverse().find((turn) => smallTalk(turn.question) === null)?.question;
