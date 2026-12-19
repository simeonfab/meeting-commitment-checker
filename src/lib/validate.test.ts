import { describe, it, expect } from "vitest";
import { validateAndAssemble } from "./validate";

const TRANSCRIPT = [
  "Sarah: I'll send the revised budget to the board by Friday.",
  "Tom: Great, I'll book the review room.",
  "Priya: Good session, thanks everyone.",
].join("\n");

describe("validateAndAssemble", () => {
  it("resets an invented deadline to Unknown", () => {
    const raw = {
      commitments: [
        {
          action: "Send the revised budget to the board",
          owner: "Sarah",
          deadline: "next Tuesday", // never spoken in the transcript
          evidence: "Sarah: I'll send the revised budget to the board by Friday.",
          evidenceStrength: "explicit",
          relevance: "someone_elses",
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.commitments).toHaveLength(1);
    expect(result.commitments[0].deadline).toBe("Unknown");
    expect(result.validationLog.some((l) => l.includes("reset to Unknown"))).toBe(true);
  });

  it("keeps a deadline whose tokens are all present in the transcript", () => {
    const raw = {
      commitments: [
        {
          action: "Send the revised budget",
          owner: "Sarah",
          deadline: "by Friday",
          evidence: "Sarah: I'll send the revised budget to the board by Friday.",
          evidenceStrength: "explicit",
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.commitments[0].deadline).toBe("by Friday");
  });

  it("moves a commitment with unmatched evidence to needsReview", () => {
    const raw = {
      commitments: [
        {
          action: "Fix the server",
          owner: "Dave",
          deadline: "tonight",
          evidence: "Dave: I will fix the server tonight.", // not in transcript
          evidenceStrength: "explicit",
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.commitments).toHaveLength(0);
    expect(result.needsReview).toHaveLength(1);
    expect(result.needsReview[0].note).toBe(
      "Evidence could not be matched to the transcript",
    );
  });

  it("resets an owner who is not in the transcript to Unknown", () => {
    const raw = {
      commitments: [
        {
          action: "Book the review room",
          owner: "Dave", // not a speaker, not a whole word in the transcript
          deadline: "Unknown",
          evidence: "Tom: Great, I'll book the review room.",
          evidenceStrength: "strongly_implied",
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.commitments[0].owner).toBe("Unknown");
    expect(result.validationLog.some((l) => l.includes("reset to Unknown"))).toBe(true);
  });

  it("recomputes relevance from owner and the selected speaker, ignoring the model", () => {
    const raw = {
      commitments: [
        {
          action: "Send the budget",
          owner: "Sarah",
          deadline: "by Friday",
          evidence: "Sarah: I'll send the revised budget to the board by Friday.",
          evidenceStrength: "explicit",
          relevance: "someone_elses", // model is wrong; server must correct
        },
        {
          action: "Book the room",
          owner: "Tom",
          deadline: "Unknown",
          evidence: "Tom: Great, I'll book the review room.",
          evidenceStrength: "explicit",
          relevance: "mine", // model is wrong
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT, "Sarah");
    expect(result.commitments[0].relevance).toBe("mine");
    expect(result.commitments[1].relevance).toBe("someone_elses");
  });

  it("marks relevance unknown when no speaker is selected", () => {
    const raw = {
      commitments: [
        {
          action: "Send the budget",
          owner: "Sarah",
          deadline: "by Friday",
          evidence: "Sarah: I'll send the revised budget to the board by Friday.",
          evidenceStrength: "explicit",
        },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.commitments[0].relevance).toBe("unknown");
  });

  it("truncates whatChanged to five items", () => {
    const raw = {
      whatChanged: ["a", "b", "c", "d", "e", "f", "g"],
      commitments: [],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.whatChanged).toHaveLength(5);
  });

  it("drops excluded and review items whose evidence is not in the transcript", () => {
    const raw = {
      needsReview: [
        { possibleAction: "ghost", evidence: "Nobody: made this up.", note: "x" },
      ],
      excluded: [
        { statement: "Also invented.", classification: "Information", reason: "y" },
      ],
    };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.needsReview).toHaveLength(0);
    expect(result.excluded).toHaveLength(0);
  });

  it("computes speakers from the transcript, not the model", () => {
    const raw = { speakers: ["Ignored"], commitments: [] };
    const result = validateAndAssemble(raw, TRANSCRIPT);
    expect(result.speakers).toEqual(["Sarah", "Tom", "Priya"]);
  });
});
