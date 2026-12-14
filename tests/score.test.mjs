import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { CHECK_NAMES, VIEWPORTS, scoreVariant } from "../validator/score.mjs";

const rows = () => VIEWPORTS.map((view, i) => ({
  ...view,
  pixelMatchPercent: i === 0 ? 90 : 80,
  checks: Object.fromEntries(CHECK_NAMES.map((name) => [name, true])),
}));
test("viewport results are weighted equally, then blended using the policy", () => {
  const result = scoreVariant("working", rows());
  assert.equal(result.visualScore, 85);
  assert.equal(result.interactionScore, 100);
  assert.equal(result.score, 91.75);
  assert.equal(result.gatePassed, true);
});
test("the gate rejects perfect-looking submissions that fail mobile completion", () => {
  const resultRows = rows();
  for (const row of resultRows) row.pixelMatchPercent = 100;
  resultRows[1].checks.validSubmissionCompletes = false;
  const result = scoreVariant("nonfunctional", resultRows);
  assert.equal(result.visualScore, 100);
  assert.equal(result.interactionScore, 87.5);
  assert.equal(result.gatePassed, false);
  assert.equal(result.score, 0);
});
test("invalid viewport shapes, malformed metrics and missing assertions are rejected", () => {
  assert.throws(() => scoreVariant("missing", []), /Missing viewport/);
  assert.throws(() => scoreVariant("swapped", rows().reverse()), /Unexpected viewport/);
  const resultRows = rows();
  resultRows[0].pixelMatchPercent = Number.NaN;
  assert.throws(() => scoreVariant("bad-number", resultRows), /Invalid pixel-match/);
  delete resultRows[1].checks.consentStartsUnchecked;
  resultRows[0].pixelMatchPercent = 100;
  assert.throws(() => scoreVariant("bad-assertion", resultRows), /Missing boolean check/);
});
test("checked-in evidence conforms to the scorer and compares visually identical fixtures", async () => {
  const evidence = JSON.parse(await readFile(new URL("../public/benchmark-evidence.json", import.meta.url), "utf8"));
  assert.equal(evidence.kind, "local-fixture-benchmark");
  assert.equal(evidence.schemaVersion, 1);
  assert.deepEqual(evidence.variants.map(({ id }) => id), ["working", "nonfunctional"]);
  for (const variant of evidence.variants) {
    assert.deepEqual(variant, scoreVariant(variant.id, variant.viewports));
    for (const view of variant.viewports) {
      assert.match(view.referenceSha256, /^[a-f0-9]{64}$/);
      assert.match(view.screenshotSha256, /^[a-f0-9]{64}$/);
    }
  }
  assert.equal(evidence.variants[0].gatePassed, true);
  assert.equal(evidence.variants[1].gatePassed, false);
  assert.equal(evidence.variants[1].score, 0);
  assert.deepEqual(evidence.variants[0].viewports.map((v) => v.screenshotSha256),
    evidence.variants[1].viewports.map((v) => v.screenshotSha256));
});
