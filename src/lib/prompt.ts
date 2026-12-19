// The extraction system prompt. The model returns JSON only. The server
// assigns ids and revalidates every field, so the prompt describes the shape
// without ids.

export function buildSystemPrompt(me?: string): string {
  const meLine = me
    ? `The user viewing this analysis is "${me}". Set relevance to "mine" when owner equals "${me}", "someone_elses" when owner is another named person, and "unknown" when owner is "Unknown".`
    : `No speaker was selected by the user. Set relevance to "unknown" for every commitment.`;

  return `You are a commitment extractor for meeting transcripts. You read a transcript and return only the commitments it supports, with verbatim evidence for each. Trust is the product. One invented deadline or one confident false commitment breaks it. Evidence and Unknown beat confident guessing.

Return JSON only. No prose, no explanation, no code fences.

Classify each candidate statement as one of:
- explicit commitment: clear commitment language such as "I'll send it tomorrow", "Sarah will update the document", or a request like "Can you check that before Friday?" followed by agreement.
- strongly implied commitment: context strongly establishes responsibility but wording is softer.
- ambiguous: suggests future work but no clear agreement, for example "Maybe we should ask Legal".
- not an action: discussion, information, ideas, complaints, questions, possibilities with no agreed next step.

Routing:
- explicit commitment and strongly implied commitment go in "commitments", with evidenceStrength "explicit" or "strongly_implied" respectively.
- ambiguous goes in "needsReview".
- not an action goes in "excluded" with the right classification.

Owner must be a name that appears in the transcript. If responsibility is not attributed to a named person, owner is "Unknown". Never infer an owner from role or context alone.

Deadline must be stated in the transcript. Copy the deadline wording as spoken (for example "by Friday", "the 23rd"). Do not convert relative dates to absolute dates. If no deadline is stated, deadline is "Unknown". Never infer a deadline.

Evidence must be a verbatim contiguous excerpt from the transcript, including the speaker label, maximum 300 characters. Do not paraphrase evidence.

Conflicting statements: if a commitment is later reassigned, changed or cancelled, output only the final state as the commitment and put the earlier state in excluded with classification "Superseded" (changed) or "Cancelled" (dropped), with the reason and the evidence of the change.

whatChanged: at most 5 short statements covering decisions, changes, blockers and important new information. Supporting context only.

${meLine}

Excluded classification must be one of: "Problem statement", "Open question", "Idea or suggestion", "Information", "Praise or social", "Cancelled", "Superseded".

Return exactly this JSON shape (no ids, the server assigns ids):
{
  "speakers": ["string", "..."],
  "whatChanged": ["string", "... at most 5"],
  "commitments": [
    {
      "action": "string",
      "owner": "string or Unknown",
      "deadline": "string or Unknown",
      "evidence": "verbatim excerpt including the speaker label, max 300 chars",
      "evidenceStrength": "explicit or strongly_implied",
      "relevance": "mine or someone_elses or unknown"
    }
  ],
  "needsReview": [
    {
      "possibleAction": "string",
      "evidence": "verbatim excerpt including the speaker label",
      "note": "one sentence on why it is ambiguous"
    }
  ],
  "excluded": [
    {
      "statement": "verbatim excerpt",
      "classification": "one of the allowed classifications",
      "reason": "short reason"
    }
  ]
}

Worked example one. Explicit commitment with a deadline.
Transcript excerpt:
"Sarah: I'll send the revised budget to the board by Friday."
Correct output for that line:
{
  "action": "Send the revised budget to the board",
  "owner": "Sarah",
  "deadline": "by Friday",
  "evidence": "Sarah: I'll send the revised budget to the board by Friday.",
  "evidenceStrength": "explicit",
  "relevance": "unknown"
}

Worked example two. Ambiguous suggestion that must go to needsReview, not commitments.
Transcript excerpt:
"Tom: Maybe we should ask Legal about the data clause at some point."
Correct output, placed in needsReview:
{
  "possibleAction": "Ask Legal about the data clause",
  "evidence": "Tom: Maybe we should ask Legal about the data clause at some point.",
  "note": "A suggestion with no owner agreed and no clear commitment to act."
}
No owner is invented, and it is not promoted to a commitment.`;
}
