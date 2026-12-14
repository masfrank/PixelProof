export const VIEWPORTS = Object.freeze([
  Object.freeze({ width: 1440, height: 900 }),
  Object.freeze({ width: 390, height: 844 }),
]);

export const CHECK_NAMES = Object.freeze([
  "noHorizontalOverflow", "consentStartsUnchecked", "invalidInputRejected", "validSubmissionCompletes",
]);

const round = (n) => Math.round(n * 10000) / 10000;

export function scoreVariant(id, viewports) {
  if (!Array.isArray(viewports) || viewports.length !== VIEWPORTS.length) throw new TypeError("Missing viewport results");
  for (const [{ width, height }, row] of VIEWPORTS.map((vp, i) => [vp, viewports[i]])) {
    if (row?.width !== width || row.height !== height) throw new TypeError("Unexpected viewport");
    if (!Number.isFinite(row.pixelMatchPercent) || row.pixelMatchPercent < 0 || row.pixelMatchPercent > 100) {
      throw new TypeError("Invalid pixel-match percentage");
    }
    if (!CHECK_NAMES.every((name) => typeof row.checks?.[name] === "boolean")) throw new TypeError("Missing boolean check");
  }
  const visualScore = round(viewports.reduce((sum, row) => sum + row.pixelMatchPercent, 0) / viewports.length);
  const checked = viewports.flatMap((row) => CHECK_NAMES.map((name) => row.checks[name]));
  const interactionScore = round(100 * checked.filter(Boolean).length / checked.length);
  const gatePassed = checked.every(Boolean);
  const score = gatePassed ? round(0.55 * visualScore + 0.45 * interactionScore) : 0;
  return { id, score, visualScore, interactionScore, gatePassed, viewports };
}
