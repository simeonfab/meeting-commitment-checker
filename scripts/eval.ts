// Benchmark eval. Runs the extraction and validation pipeline directly (not
// over HTTP) against the five labelled fixtures, matches predicted commitments
// to labelled ones, and reports precision, recall, owner accuracy and deadline
// hallucination rate per transcript and overall.
//
// Live mode (ANTHROPIC_API_KEY set) calls the model. Dry-run mode (no key) uses
// the saved fixture responses in fixtures/responses and is clearly marked as
// not live-verified.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateAndAssemble } from "../src/lib/validate";
import type { AnalyseResponse, Commitment } from "../src/lib/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const RUNS = 3;
const ACTION_SIMILARITY_THRESHOLD = 0.6;

const TARGETS = {
  precision: 0.9,
  recall: 0.85,
  ownerAccuracy: 0.95,
  deadlineHallucination: 0,
};

interface Label {
  action: string;
  owner: string;
  deadline: string;
  evidence: string;
}

// Load ANTHROPIC_* from .env.local if present, without overriding real env.
function loadEnvLocal() {
  const file = path.join(ROOT, ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const [, key, rawVal] = m;
    if (process.env[key]) continue;
    process.env[key] = rawVal.replace(/^["']|["']$/g, "");
  }
}

function tokens(s: string): Set<string> {
  return new Set((s.toLowerCase().match(/[a-z0-9]+/g) ?? []));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/** A predicted commitment matches a label on evidence overlap or action similarity. */
function matches(pred: Commitment, label: Label): boolean {
  const pe = normalize(pred.evidence);
  const le = normalize(label.evidence);
  if (le.length > 0 && (pe.includes(le) || le.includes(pe))) return true;
  return jaccard(tokens(pred.action), tokens(label.action)) >= ACTION_SIMILARITY_THRESHOLD;
}

function deadlineTokensPresent(deadline: string, transcript: string): boolean {
  const haystack = transcript.toLowerCase();
  const toks = deadline.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return toks.length > 0 && toks.every((t) => haystack.includes(t));
}

interface FixtureMetrics {
  id: string;
  labels: number;
  predicted: number;
  truePositives: number;
  precision: number;
  recall: number;
  ownerDenom: number;
  ownerCorrect: number;
  ownerAccuracy: number | null;
  deadlineHallucinations: number;
  deadlineHallucinationRate: number;
  needsReview: number;
  excluded: number;
}

function scoreFixture(
  id: string,
  transcript: string,
  labels: Label[],
  result: AnalyseResponse,
): FixtureMetrics {
  const preds = result.commitments;
  const usedPred = new Set<number>();
  const matchedLabelToPred = new Map<number, number>();

  // Greedy one-to-one match: each label takes the first unused matching prediction.
  labels.forEach((label, li) => {
    for (let pi = 0; pi < preds.length; pi++) {
      if (usedPred.has(pi)) continue;
      if (matches(preds[pi], label)) {
        usedPred.add(pi);
        matchedLabelToPred.set(li, pi);
        break;
      }
    }
  });

  const truePositives = matchedLabelToPred.size;
  const precision = preds.length === 0 ? (labels.length === 0 ? 1 : 0) : truePositives / preds.length;
  const recall = labels.length === 0 ? 1 : truePositives / labels.length;

  // Owner accuracy over matched pairs where the label has a named owner.
  let ownerDenom = 0;
  let ownerCorrect = 0;
  matchedLabelToPred.forEach((pi, li) => {
    const label = labels[li];
    if (label.owner !== "Unknown") {
      ownerDenom++;
      if (preds[pi].owner.toLowerCase() === label.owner.toLowerCase()) ownerCorrect++;
    }
  });

  // Deadline hallucination: predicted deadline not Unknown where the matched
  // label is Unknown, or predicted deadline whose tokens are absent from the
  // transcript.
  const predToLabel = new Map<number, number>();
  matchedLabelToPred.forEach((pi, li) => predToLabel.set(pi, li));
  let deadlineHallucinations = 0;
  preds.forEach((pred, pi) => {
    if (pred.deadline === "Unknown") return;
    const li = predToLabel.get(pi);
    const labelUnknown = li !== undefined && labels[li].deadline === "Unknown";
    const tokensAbsent = !deadlineTokensPresent(pred.deadline, transcript);
    if (labelUnknown || tokensAbsent) deadlineHallucinations++;
  });

  return {
    id,
    labels: labels.length,
    predicted: preds.length,
    truePositives,
    precision,
    recall,
    ownerDenom,
    ownerCorrect,
    ownerAccuracy: ownerDenom === 0 ? null : ownerCorrect / ownerDenom,
    deadlineHallucinations,
    deadlineHallucinationRate: preds.length === 0 ? 0 : deadlineHallucinations / preds.length,
    needsReview: result.needsReview.length,
    excluded: result.excluded.length,
  };
}

interface Fixture {
  id: string;
  transcript: string;
  labels: Label[];
}

function loadFixtures(): Fixture[] {
  const tDir = path.join(ROOT, "fixtures", "transcripts");
  const files = readdirSync(tDir).filter((f) => f.endsWith(".txt")).sort();
  return files.map((file) => {
    const id = file.slice(0, 2);
    const transcript = readFileSync(path.join(tDir, file), "utf8");
    const labelFile = path.join(ROOT, "fixtures", "labels", `${id}.json`);
    const labels = (JSON.parse(readFileSync(labelFile, "utf8")).commitments ?? []) as Label[];
    return { id, transcript, labels };
  });
}

async function predict(
  fixture: Fixture,
  live: boolean,
): Promise<AnalyseResponse> {
  if (live) {
    const { analyse } = await import("../src/lib/analyse");
    return analyse(fixture.transcript);
  }
  const raw = JSON.parse(
    readFileSync(path.join(ROOT, "fixtures", "responses", `${fixture.id}.json`), "utf8"),
  );
  return validateAndAssemble(raw, fixture.transcript);
}

function pct(n: number | null): string {
  return n === null ? "n/a" : (n * 100).toFixed(1) + "%";
}

async function main() {
  loadEnvLocal();
  const live = Boolean(process.env.ANTHROPIC_API_KEY);
  const fixtures = loadFixtures();

  console.log("Meeting Commitment Checker eval");
  console.log(live ? "Mode: LIVE (calling the model)" : "Mode: DRY-RUN (saved fixture responses, NOT live-verified)");
  console.log(`Model: ${process.env.ANTHROPIC_MODEL ?? "(unset)"}`);
  console.log(`Runs: ${RUNS}\n`);

  const perRunOverall: {
    precision: number;
    recall: number;
    ownerAccuracy: number;
    deadlineHallucinationRate: number;
  }[] = [];

  const lastRunTable: Record<string, string>[] = [];
  const allRunsRaw: unknown[] = [];

  for (let run = 0; run < RUNS; run++) {
    let sumTP = 0;
    let sumPred = 0;
    let sumLabels = 0;
    let sumOwnerDenom = 0;
    let sumOwnerCorrect = 0;
    let sumHallucinations = 0;
    let sumNeedsReview = 0;
    let sumExcluded = 0;
    const runRows: FixtureMetrics[] = [];

    for (const fixture of fixtures) {
      const result = await predict(fixture, live);
      const m = scoreFixture(fixture.id, fixture.transcript, fixture.labels, result);
      runRows.push(m);
      sumTP += m.truePositives;
      sumPred += m.predicted;
      sumLabels += m.labels;
      sumOwnerDenom += m.ownerDenom;
      sumOwnerCorrect += m.ownerCorrect;
      sumHallucinations += m.deadlineHallucinations;
      sumNeedsReview += m.needsReview;
      sumExcluded += m.excluded;
    }

    const overall = {
      precision: sumPred === 0 ? 1 : sumTP / sumPred,
      recall: sumLabels === 0 ? 1 : sumTP / sumLabels,
      ownerAccuracy: sumOwnerDenom === 0 ? 1 : sumOwnerCorrect / sumOwnerDenom,
      deadlineHallucinationRate: sumPred === 0 ? 0 : sumHallucinations / sumPred,
    };
    perRunOverall.push(overall);
    allRunsRaw.push({ run: run + 1, rows: runRows, overall });

    if (run === RUNS - 1) {
      for (const m of runRows) {
        lastRunTable.push({
          transcript: m.id,
          labels: String(m.labels),
          predicted: String(m.predicted),
          precision: pct(m.precision),
          recall: pct(m.recall),
          ownerAcc: pct(m.ownerAccuracy),
          deadlineHalluc: pct(m.deadlineHallucinationRate),
          needsReview: String(m.needsReview),
          excluded: String(m.excluded),
        });
      }
    }
  }

  console.log("Per-transcript metrics (final run):");
  console.table(lastRunTable);

  const spread = (key: keyof (typeof perRunOverall)[number]) => {
    const vals = perRunOverall.map((o) => o[key]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    return { min, max, mean };
  };

  const overallMetrics = {
    precision: spread("precision"),
    recall: spread("recall"),
    ownerAccuracy: spread("ownerAccuracy"),
    deadlineHallucinationRate: spread("deadlineHallucinationRate"),
  };

  const mark = (mean: number, target: number, higherIsBetter = true) =>
    (higherIsBetter ? mean >= target : mean <= target) ? "PASS" : "MISS";

  console.log("\nOverall metrics across", RUNS, "runs (mean, with min-max spread):");
  console.log(
    `  Commitment precision:          ${pct(overallMetrics.precision.mean)}  [spread ${pct(overallMetrics.precision.min)} to ${pct(overallMetrics.precision.max)}]  target >= ${pct(TARGETS.precision)}  ${mark(overallMetrics.precision.mean, TARGETS.precision)}`,
  );
  console.log(
    `  Commitment recall:             ${pct(overallMetrics.recall.mean)}  [spread ${pct(overallMetrics.recall.min)} to ${pct(overallMetrics.recall.max)}]  target >= ${pct(TARGETS.recall)}  ${mark(overallMetrics.recall.mean, TARGETS.recall)}`,
  );
  console.log(
    `  Owner accuracy (named owners): ${pct(overallMetrics.ownerAccuracy.mean)}  [spread ${pct(overallMetrics.ownerAccuracy.min)} to ${pct(overallMetrics.ownerAccuracy.max)}]  target >= ${pct(TARGETS.ownerAccuracy)}  ${mark(overallMetrics.ownerAccuracy.mean, TARGETS.ownerAccuracy)}`,
  );
  console.log(
    `  Deadline hallucination rate:   ${pct(overallMetrics.deadlineHallucinationRate.mean)}  [spread ${pct(overallMetrics.deadlineHallucinationRate.min)} to ${pct(overallMetrics.deadlineHallucinationRate.max)}]  target = ${pct(TARGETS.deadlineHallucination)}  ${mark(overallMetrics.deadlineHallucinationRate.mean, TARGETS.deadlineHallucination, false)}`,
  );

  if (!live) {
    console.log(
      "\nNOTE: DRY-RUN. These numbers come from hand-authored fixture responses and\nmeasure the validation and matching pipeline, not live model accuracy. Live\nverification is blocked until ANTHROPIC_API_KEY is set.",
    );
  }

  const outDir = path.join(ROOT, "eval-results");
  mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outFile = path.join(outDir, `${stamp}.json`);
  writeFileSync(
    outFile,
    JSON.stringify(
      {
        mode: live ? "live" : "dry-run",
        liveVerified: live,
        model: process.env.ANTHROPIC_MODEL ?? null,
        runs: RUNS,
        targets: TARGETS,
        overall: overallMetrics,
        perRun: allRunsRaw,
        generatedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
    "utf8",
  );
  console.log(`\nResults written to ${path.relative(ROOT, outFile)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
