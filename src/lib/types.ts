// Domain types for the Meeting Commitment Checker.
// These match the engineering handoff exactly. The server assigns ids;
// the model returns everything except ids.

export type EvidenceStrength = "explicit" | "strongly_implied" | "confirmed_by_user";

export type Relevance = "mine" | "someone_elses" | "unknown";

export interface Commitment {
  id: string;
  action: string;
  /** A name that appears in the transcript, or the literal "Unknown". */
  owner: string;
  /** Deadline wording as spoken, or the literal "Unknown". */
  deadline: string;
  /** Verbatim contiguous excerpt from the transcript, including the speaker label. */
  evidence: string;
  evidenceStrength: EvidenceStrength;
  relevance: Relevance;
}

export interface ReviewItem {
  id: string;
  possibleAction: string;
  evidence: string;
  /** One sentence on why it is ambiguous. */
  note: string;
}

export type ExcludedClassification =
  | "Problem statement"
  | "Open question"
  | "Idea or suggestion"
  | "Information"
  | "Praise or social"
  | "Cancelled"
  | "Superseded"
  | "Marked by you";

export interface ExcludedItem {
  id: string;
  /** Verbatim excerpt from the transcript. */
  statement: string;
  classification: ExcludedClassification;
  reason: string;
}

export interface AnalysisResult {
  speakers: string[];
  /** At most 5 short statements. */
  whatChanged: string[];
  commitments: Commitment[];
  needsReview: ReviewItem[];
  excluded: ExcludedItem[];
}

export interface Correction {
  originalText: string;
  aiClassification: "needs_review";
  userClassification: "action" | "not_an_action";
  /** The supporting evidence excerpt. */
  supportingContext: string;
  reason?: string;
  /** ISO string. */
  createdAt: string;
}

/**
 * The API response: the validated result plus a plain-text validation log for
 * the debug panel.
 */
export interface AnalyseResponse extends AnalysisResult {
  validationLog: string[];
}
