import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { countedConflict, fingerprintConflict, type RunMeta } from "../lib/eval-report";
import { REQUEST_FINGERPRINT } from "../lib/groq-request";
import { PUBLISHED_REPORT, runName } from "../lib/published-report";
import { parseEvalArgs } from "../scripts/eval-runner";

// Step 86b (owner decision 8 Dec): the version 3 run labels, like the version 2 ones.

// The fingerprints versions 1 and 2 were counted with, copied by hand from their reports.
const V1 = "b6cbcebee5df9b5846fc85e02423ecdc0c46b42ae5e23b47f68e4a6f8fd0c2e0";
const V2 = "49833bd4efaff229d05d3c767a19bd5a7d7390a4afe8ef35a222100559cb96e9";
// The fingerprint version 3 was counted with, copied by hand from its two reports.
const V3 = "8cb888a6fec4916f15067b130795e140424197088bcb8689b93dbbbf1c1641a8";
// Two invented ones for version 3.
const V3A = "a".repeat(64);
const V3B = "b".repeat(64);

const earlier = [
  { file: "2026-11-29-counted-1.json", label: "counted-1", fingerprint: V1 },
  { file: "2026-12-06-v2-counted-1.json", label: "v2-counted-1", fingerprint: V2 },
];

describe("the version 3 labels", () => {
  it.each(["v3-counted-1", "v3-counted-2"])("%s is accepted, with the default cases file and report folder", (label) => {
    expect(parseEvalArgs(["--label", label])).toEqual({ label, cases: "evals/cases.json", out: "docs/evals" });
  });

  it("there is no third counted run", () => {
    expect(parseEvalArgs(["--label", "v3-counted-3"])).toHaveProperty("error");
  });

  it("one counted run per date, across all three versions", () => {
    const first = ["2026-12-09-v3-counted-1.json"];
    expect(countedConflict(first, "2026-12-09", "v3-counted-2")).toMatch(/counted run already exists for 2026-12-09/);
    expect(countedConflict(first, "2026-12-09", "v3-counted-1")).toMatch(/counted run/);
    expect(countedConflict(first, "2026-12-09", "v2-counted-2")).toMatch(/counted run/);
    expect(countedConflict(["2026-12-09-v2-counted-1.json"], "2026-12-09", "v3-counted-1")).toMatch(/counted run/);
    expect(countedConflict(["2026-12-09-counted-1.json"], "2026-12-09", "v3-counted-1")).toMatch(/counted run/);
    expect(countedConflict(first, "2026-12-10", "v3-counted-2")).toBeNull();
    expect(countedConflict(["2026-12-09-v3-practice.json"], "2026-12-09", "v3-counted-1")).toBeNull();
  });

  it("a version 3 counted run may not use version 1's fingerprint", () => {
    expect(fingerprintConflict(earlier, "v3-counted-1", V1)).toBe(
      "Refusing to start: this request fingerprint is the one version 1's counted runs used (2026-11-29-counted-1.json). Version 3 counted runs need the version 3 request.",
    );
  });

  it("a version 3 counted run may not use version 2's fingerprint", () => {
    expect(fingerprintConflict(earlier, "v3-counted-2", V2)).toBe(
      "Refusing to start: this request fingerprint is the one version 2's counted runs used (2026-12-06-v2-counted-1.json). Version 3 counted runs need the version 3 request.",
    );
  });

  it("both version 3 counted runs must share one fingerprint", () => {
    const first = { file: "2026-12-09-v3-counted-1.json", label: "v3-counted-1", fingerprint: V3A };
    expect(fingerprintConflict([...earlier, first], "v3-counted-2", V3B)).toBe(
      "Refusing to start: version 3 counted runs must share one request fingerprint, and 2026-12-09-v3-counted-1.json used a different one.",
    );
    expect(fingerprintConflict([...earlier, first], "v3-counted-2", V3A)).toBeNull();
  });

  // Until Step 114 (17 Dec) today's request was version 3's. Step 114 changed one line of the
  // instructions, so a run with today's request must not be counted as a version 3 run.
  it("the reports committed in docs/evals allow version 3's request, and refuse version 2's and today's", () => {
    // Read the way scripts/eval.ts reads them: every counted report in the folder.
    const dir = new URL("../docs/evals/", import.meta.url);
    const reports = readdirSync(dir)
      .filter((file) => /counted-[12]\.json$/.test(file))
      .map((file) => {
        const meta = (JSON.parse(readFileSync(new URL(file, dir), "utf8")) as { meta: RunMeta }).meta;
        return { file, label: meta.label, fingerprint: meta.fingerprint };
      });
    expect(fingerprintConflict(reports, "v3-counted-1", V1)).toMatch(/version 1's counted runs used/);
    expect(fingerprintConflict(reports, "v3-counted-1", V2)).toMatch(/version 2's counted runs used/);
    expect(fingerprintConflict(reports, "v3-counted-1", V3)).toBeNull();
    expect(fingerprintConflict(reports, "v3-counted-1", REQUEST_FINGERPRINT)).toMatch(/version 3 counted runs must share one request fingerprint/);
  });

  it("the practice and held-out runs are not compared", () => {
    for (const label of ["v3-practice", "v3-heldout"]) expect(fingerprintConflict(earlier, label, V2)).toBeNull();
  });

  it("the counted runs have their approved public names, and v3-heldout has none", () => {
    expect(runName("v3-counted-1")).toBe("counted run 1, version 3");
    expect(runName("v3-counted-2")).toBe("counted run 2, version 3");
    expect(() => runName("v3-heldout")).toThrow(/No public name/);
    // Adding a name publishes nothing; since 10 Dec (Step 92) the published report is version 3's counted run 2.
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-10-v3-counted-2.json");
  });
});

describe("v3-heldout has the same outside-the-repo checks as v2-heldout", () => {
  let project: string;
  let outside: string;
  let cases: string;

  beforeAll(() => {
    project = mkdtempSync(join(tmpdir(), "firstline-v3-project-"));
    outside = mkdtempSync(join(tmpdir(), "firstline-v3-outside-"));
    cases = join(outside, "invented.json");
    writeFileSync(cases, '{"cases": []}');
  });
  afterAll(() => {
    rmSync(project, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  });

  it("is accepted with its cases file and report folder outside the project folder", () => {
    expect(parseEvalArgs(["--label", "v3-heldout", "--cases", cases, "--out", outside], project)).toEqual({
      label: "v3-heldout",
      cases,
      out: outside,
    });
  });

  it("is refused with a cases file inside the project folder", () => {
    const refused = {
      error:
        "Refusing to start: --label v3-heldout needs a --cases file OUTSIDE the project folder, so held-out questions never land in the repo.",
    };
    expect(parseEvalArgs(["--label", "v3-heldout", "--cases", join(project, "x.json"), "--out", outside], project)).toEqual(refused);
    expect(parseEvalArgs(["--label", "v3-heldout"], project)).toEqual(refused);
  });

  it("is refused with a report folder inside the project folder", () => {
    const refused = {
      error:
        "Refusing to start: --label v3-heldout needs an --out folder OUTSIDE the project folder, so held-out results never land in the repo.",
    };
    expect(parseEvalArgs(["--label", "v3-heldout", "--cases", cases], project)).toEqual(refused);
    expect(parseEvalArgs(["--label", "v3-heldout", "--cases", cases, "--out", join(project, "x")], project)).toEqual(refused);
  });

  it("is never counted", () => {
    expect(countedConflict(["2026-12-09-v3-counted-1.json"], "2026-12-09", "v3-heldout")).toBeNull();
    expect(countedConflict(["2026-12-09-v3-heldout.json"], "2026-12-09", "v3-counted-1")).toBeNull();
  });
});
