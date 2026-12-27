// Step 125: the own-articles test, wired to the files, the key and the Claude API.
// The logic, and its tests, are in own-test-runner.ts.
//
//   npm run own-test                      free: a dry run, nothing sent, no key read
//   npm run own-test -- --go OWN-125      the real run, only after the owner's go

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { AI_TIMEOUT_MS } from "../lib/answer";
import { anthropicClient } from "../lib/anthropic";
import { ownTestMain } from "./own-test-runner";

let code: number;
try {
  code = await ownTestMain(process.argv.slice(1), {
    out: (line) => process.stdout.write(`${line}\n`),
    read: (path) => readFileSync(path, "utf8"),
    exists: existsSync,
    write: (path, text) => {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text, "utf8");
    },
    today: () => new Date().toISOString().slice(0, 10),
    key: () => {
      if (existsSync(".env.local")) process.loadEnvFile(".env.local");
      return process.env.ANTHROPIC_API_KEY;
    },
    ask: (apiKey, params) => anthropicClient(apiKey).messages.create(params, { timeout: AI_TIMEOUT_MS }),
  });
} catch (error) {
  process.stdout.write(`The run stopped: ${error instanceof Error ? error.name : "unknown error"}. Nothing was written.\n`);
  code = 1;
}
process.exit(code);
