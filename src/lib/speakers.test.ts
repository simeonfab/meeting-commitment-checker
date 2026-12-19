import { describe, it, expect } from "vitest";
import { detectSpeakers } from "./speakers";

describe("detectSpeakers", () => {
  it("detects a plain 'Name: text' line", () => {
    const t = ["Sarah: I'll send it tomorrow.", "Sarah: Done."].join("\n");
    expect(detectSpeakers(t)).toEqual(["Sarah"]);
  });

  it("handles six line formats including timestamps and titled names", () => {
    const transcript = [
      "Sarah: Kicking us off.", // 1 plain
      "00:12 Tom: Sounds good.", // 2 mm:ss no brackets
      "[00:20] Tom: I agree.", // 3 bracketed
      "00:12:05 Priya: One question.", // 4 hh:mm:ss
      "(10:32 AM) Dev: Answering that.", // 5 paren with AM
      "Dr. Amina: Final note.", // 6 titled name with a period and space
      "Sarah: Wrapping up.",
    ].join("\n");
    // Each appears at least once, transcript is short (<= 6 distinct, < 40 lines).
    expect(detectSpeakers(transcript)).toEqual([
      "Sarah",
      "Tom",
      "Priya",
      "Dev",
      "Dr. Amina",
    ]);
  });

  it("returns unique names in order of first appearance", () => {
    const t = [
      "Tom: Hi.",
      "Sarah: Hello.",
      "Tom: Again.",
      "Sarah: Yep.",
    ].join("\n");
    expect(detectSpeakers(t)).toEqual(["Tom", "Sarah"]);
  });

  it("drops a single stray match ('Note:') in a busy transcript (>6 names)", () => {
    const lines = [
      "Alice: one",
      "Bob: two",
      "Cara: three",
      "Dan: four",
      "Eve: five",
      "Finn: six",
      "Gita: seven",
      "Note: the API is slow", // single occurrence, 8th distinct name
      "Alice: nine",
    ];
    const result = detectSpeakers(lines.join("\n"));
    expect(result).not.toContain("Note");
    // Alice speaks twice so survives; the others are single but there are
    // more than six distinct names, so single-shot names are dropped.
    expect(result).toEqual(["Alice"]);
  });

  it("drops a single stray match in a long transcript (>= 40 lines)", () => {
    const body: string[] = [];
    for (let i = 0; i < 42; i++) {
      body.push(i % 2 === 0 ? "Sarah: line " + i : "Tom: line " + i);
    }
    body.push("Note: the build is red");
    const result = detectSpeakers(body.join("\n"));
    expect(result).toEqual(["Sarah", "Tom"]);
    expect(result).not.toContain("Note");
  });

  it("keeps single-occurrence names in a short, small-cast transcript", () => {
    const t = [
      "Sarah: I'll own the deck.",
      "Tom: I'll book the room.",
      "Priya: I'll send the invite.",
    ].join("\n");
    expect(detectSpeakers(t)).toEqual(["Sarah", "Tom", "Priya"]);
  });

  it("ignores lines with no colon-space and empty input", () => {
    expect(detectSpeakers("")).toEqual([]);
    expect(detectSpeakers("just some prose with no speakers")).toEqual([]);
    expect(detectSpeakers("URL: https://example.com only once, busy\nA: 1\nB: 2\nC: 3\nD: 4\nE: 5\nF: 6\nG: 7")).not.toContain("URL");
  });
});
