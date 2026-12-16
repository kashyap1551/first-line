// Step 100: the held-out run, wired to the real folder, the real key and the Claude API.
// The logic, and its tests, are in heldout-runner.ts. Usage and options are described there.
//
//   npm run heldout            free: what it would do and the most it could cost
//   npm run heldout -- --go    the real run

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { AI_TIMEOUT_MS } from "../lib/answer";
import { anthropicClient } from "../lib/anthropic";
import { heldoutMain } from "./heldout-runner";

let code: number;
try {
  code = await heldoutMain(process.argv.slice(1), {
    out: (line) => process.stdout.write(`${line}\n`),
    env: process.env,
    home: homedir(),
    cwd: process.cwd(),
    interactive: process.stdin.isTTY === true,
    exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    ask: (apiKey, params) => anthropicClient(apiKey).messages.create(params, { timeout: AI_TIMEOUT_MS }),
  });
} catch {
  // Not the error's own message: it could contain a question. Nothing has been written anywhere.
  process.stdout.write("The run stopped because of an unexpected error. Nothing was written. No question is shown here on purpose.\n");
  code = 1;
}
process.exit(code);
