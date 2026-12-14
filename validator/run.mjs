import { createHash } from "node:crypto";
import { mkdir, writeFile, rename } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { chromium } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { onboardingDocument } from "./fixtures/onboarding.mjs";
import { VIEWPORTS, scoreVariant } from "./score.mjs";

const output = resolve(process.env.PIXELPROOF_EVIDENCE_FILE || "public/benchmark-evidence.json");
const artifacts = process.env.PIXELPROOF_ARTIFACT_DIR ? resolve(process.env.PIXELPROOF_ARTIFACT_DIR) : null;
const executablePath = process.env.PIXELPROOF_CHROMIUM || undefined;
const browser = await chromium.launch({ executablePath, headless: true });
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

async function isolatedPage(viewport) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1, colorScheme: "dark", reducedMotion: "reduce",
    offline: true, serviceWorkers: "block", locale: "en-US",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(3_000);
  return { context, page };
}

async function screenshot(page, html) {
  await page.setContent(html, { waitUntil: "load", timeout: 5_000 });
  return page.screenshot({ animations: "disabled", timeout: 5_000 });
}

async function observe(page) {
  const email = page.getByRole("textbox", { name: "Work email" });
  const consent = page.getByRole("checkbox", { name: "I agree to the test terms" });
  const submit = page.getByRole("button", { name: "Create workspace" });
  const result = page.getByRole("status");
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const initialNoOverflow = await noOverflow();
  const consentStartsUnchecked = !(await consent.isChecked()) && await submit.isDisabled();
  await consent.check();
  await email.fill("not-an-email");
  await submit.click();
  const invalidInputRejected = (await result.textContent()) === "Enter a valid email and accept the test terms.";
  await email.fill("demo@example.test");
  await submit.click();
  const validSubmissionCompletes = (await result.textContent()) === "Workspace created";
  const noHorizontalOverflow = initialNoOverflow && await noOverflow();
  return { noHorizontalOverflow, consentStartsUnchecked, invalidInputRejected, validSubmissionCompletes };
}

try {
  if (artifacts) await mkdir(artifacts, { recursive: true });
  const variants = new Map([["working", []], ["nonfunctional", []]]);
  for (const viewport of VIEWPORTS) {
    const { width, height } = viewport;
    const reference = await isolatedPage(viewport);
    let expected;
    try { expected = await screenshot(reference.page, onboardingDocument({ reference: true })); }
    finally { await reference.context.close(); }
    const target = PNG.sync.read(expected);
    if (artifacts) await writeFile(join(artifacts, `reference-${width}x${height}.png`), expected);
    for (const [id, rows] of variants) {
      const { page, context } = await isolatedPage(viewport);
      try {
        const actual = await screenshot(page, onboardingDocument({ complete: id === "working" }));
        const captured = PNG.sync.read(actual);
        if (captured.width !== width || captured.height !== height) throw new Error("Unexpected screenshot dimensions");
        const mismatchedPixels = pixelmatch(target.data, captured.data, null, width, height, { threshold: 0.1, includeAA: true });
        const checks = await observe(page);
        rows.push({
          ...viewport, pixelMatchPercent: Number((100 * (1 - mismatchedPixels / (width * height))).toFixed(4)),
          referenceSha256: sha256(expected), screenshotSha256: sha256(actual), checks,
        });
        if (artifacts) await writeFile(join(artifacts, `${id}-${width}x${height}.png`), actual);
      } finally { await context.close(); }
    }
  }
  const report = {
    schemaVersion: 1, kind: "local-fixture-benchmark", taskId: "onboarding-v1",
    generatedAt: new Date().toISOString(), browser: `Chromium ${browser.version()}`,
    variants: [...variants].map(([id, viewports]) => scoreVariant(id, viewports)),
  };
  if (!report.variants[0].gatePassed || report.variants[1].gatePassed) {
    throw new Error("Benchmark controls did not behave as expected");
  }
  await mkdir(dirname(output), { recursive: true });
  const temporary = output + "." + process.pid + ".tmp";
  await writeFile(temporary, JSON.stringify(report, null, 2) + "\n");
  await rename(temporary, output);
  console.log(JSON.stringify(report, null, 2));
} finally { await browser.close(); }
