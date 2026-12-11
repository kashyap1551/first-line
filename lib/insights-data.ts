// The demo set: version 3's counted run 2 (10 December), built into the code. Fixed on
// purpose: it does not move when the published report changes.
import report from "../docs/evals/2026-12-10-v3-counted-2.json";
import casesFile from "../evals/cases.json";
import { demoConversations } from "./insights";

export const DEMO_CONVERSATIONS = demoConversations(report.rows, casesFile.cases);
