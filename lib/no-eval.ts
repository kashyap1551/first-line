// No `new Function` in the browser (Step 43): zod otherwise probes whether it may compile its
// checks with `new Function`, and the Content Security Policy blocks that probe and reports a
// violation. Checking still works the same, just without that speed-up.
// Every module the browser loads that builds a zod schema imports this first: the setting is
// read when a schema is built, so it must not depend on which module happens to load first.

import { z } from "zod";

z.config({ jitless: true });
