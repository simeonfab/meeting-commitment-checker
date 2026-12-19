// Server-side validation. The model output is never trusted directly. Every
// commitment, review item and excluded item is checked against the transcript
// before it reaches the client, and ids and relevance are assigned here.

import { detectSpeakers } from "./speakers";
import type {
  AnalyseResponse,
  Commitment,
  EvidenceStrength,
  ExcludedClassification,
  ExcludedItem,
  Relevance,
  ReviewItem,
} from "./types";

const ALLOWED_CLASSIFICATIONS: ExcludedClassification[] = [
  "Problem statement",
  "Open question",
  "Idea or suggestion",
  "Information",
  "Praise or social",
  "Cancelled",
  "Superseded",
  "Marked by you",
];

function normalizeWhitespace(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function id(): string {
  return crypto.randomUUID();
}

/** Evidence must be a substring of the transcript after whitespace normalisation. */
function evidenceMatches(evidence: string, transcriptNorm: string): boolean {
  const e = normalizeWhitespace(String(evidence ?? ""));
  if (!e) return false;
  return transcriptNorm.includes(e);
}

/** Owner is valid when Unknown, a detected speaker, or a whole word in the transcript. */
function ownerValid(
  owner: string,
  transcript: string,
  speakers: string[],
): boolean {
  if (owner === "Unknown") return true;
  if (speakers.some((s) => s.toLowerCase() === owner.toLowerCase())) return true;
  const re = new RegExp(`\\b${escapeRegExp(owner)}\\b`, "i");
  return re.test(transcript);
}

/** Every alphabetic and numeric token of the deadline must appear in the transcript. */
function deadlineValid(deadline: string, transcript: string): boolean {
  if (deadline === "Unknown") return true;
  const haystack = transcript.toLowerCase();
  const tokens = deadline.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (tokens.length === 0) return false;
  return tokens.every((tok) => haystack.includes(tok));
}

function computeRelevance(owner: string, me?: string): Relevance {
  if (!me) return "unknown";
  if (owner === "Unknown") return "unknown";
  return owner.toLowerCase() === me.toLowerCase() ? "mine" : "someone_elses";
}

function coerceStrength(value: unknown): EvidenceStrength {
  return value === "explicit" ? "explicit" : "strongly_implied";
}

interface RawCommitment {
  action?: unknown;
  owner?: unknown;
  deadline?: unknown;
  evidence?: unknown;
  evidenceStrength?: unknown;
}

interface RawReviewItem {
  possibleAction?: unknown;
  evidence?: unknown;
  note?: unknown;
}

interface RawExcludedItem {
  statement?: unknown;
  classification?: unknown;
  reason?: unknown;
}

interface RawOutput {
  whatChanged?: unknown;
  commitments?: unknown;
  needsReview?: unknown;
  excluded?: unknown;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * Validate a raw model output against the transcript and assemble the final,
 * id-bearing AnalysisResult plus a plain-text validation log.
 */
export function validateAndAssemble(
  raw: unknown,
  transcript: string,
  me?: string,
): AnalyseResponse {
  const log: string[] = [];
  const speakers = detectSpeakers(transcript);
  const transcriptNorm = normalizeWhitespace(transcript);
  const model = (raw ?? {}) as RawOutput;

  const commitments: Commitment[] = [];
  const needsReview: ReviewItem[] = [];
  const excluded: ExcludedItem[] = [];

  // Commitments.
  for (const rc of asArray<RawCommitment>(model.commitments)) {
    const evidence = str(rc.evidence);
    const action = str(rc.action);

    // (a) Evidence check. A commitment with unmatched evidence is demoted.
    if (!evidenceMatches(evidence, transcriptNorm)) {
      needsReview.push({
        id: id(),
        possibleAction: action || evidence,
        evidence,
        note: "Evidence could not be matched to the transcript",
      });
      log.push(
        `Commitment "${action || "(no action)"}" demoted to Needs Review: evidence not found in transcript.`,
      );
      continue;
    }

    // (b) Owner check.
    let owner = str(rc.owner, "Unknown") || "Unknown";
    if (!ownerValid(owner, transcript, speakers)) {
      log.push(
        `Owner "${owner}" for "${action}" not found in transcript, reset to Unknown.`,
      );
      owner = "Unknown";
    }

    // (c) Deadline check.
    let deadline = str(rc.deadline, "Unknown") || "Unknown";
    if (!deadlineValid(deadline, transcript)) {
      log.push(
        `Deadline "${deadline}" for "${action}" not supported by transcript tokens, reset to Unknown.`,
      );
      deadline = "Unknown";
    }

    commitments.push({
      id: id(),
      action,
      owner,
      deadline,
      evidence,
      evidenceStrength: coerceStrength(rc.evidenceStrength),
      // (f) Relevance is recomputed on the server, never trusted from the model.
      relevance: computeRelevance(owner, me),
    });
  }

  // Needs Review from the model.
  for (const rr of asArray<RawReviewItem>(model.needsReview)) {
    const evidence = str(rr.evidence);
    if (!evidenceMatches(evidence, transcriptNorm)) {
      log.push(
        `Needs Review item dropped: evidence not found in transcript ("${normalizeWhitespace(evidence).slice(0, 60)}").`,
      );
      continue;
    }
    needsReview.push({
      id: id(),
      possibleAction: str(rr.possibleAction),
      evidence,
      note: str(rr.note),
    });
  }

  // Excluded items from the model.
  for (const re of asArray<RawExcludedItem>(model.excluded)) {
    const statement = str(re.statement);
    if (!evidenceMatches(statement, transcriptNorm)) {
      log.push(
        `Excluded item dropped: statement not found in transcript ("${normalizeWhitespace(statement).slice(0, 60)}").`,
      );
      continue;
    }
    let classification = str(re.classification) as ExcludedClassification;
    if (!ALLOWED_CLASSIFICATIONS.includes(classification) || classification === "Marked by you") {
      log.push(
        `Excluded item classification "${str(re.classification)}" not allowed from model, set to Information.`,
      );
      classification = "Information";
    }
    excluded.push({
      id: id(),
      statement,
      classification,
      reason: str(re.reason),
    });
  }

  // (d) whatChanged truncated to 5.
  const whatChangedRaw = asArray<unknown>(model.whatChanged)
    .map((w) => str(w))
    .filter((w) => w.length > 0);
  if (whatChangedRaw.length > 5) {
    log.push(`whatChanged had ${whatChangedRaw.length} items, truncated to 5.`);
  }
  const whatChanged = whatChangedRaw.slice(0, 5);

  return {
    speakers,
    whatChanged,
    commitments,
    needsReview,
    excluded,
    validationLog: log,
  };
}
