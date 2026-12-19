// Speaker detection from a plain-text transcript.
//
// A speaker line looks like: an optional timestamp, then a name of 1 to 40
// characters starting with a capital letter, then a colon and a space.
// Accepted timestamp shapes: 00:12, [00:12], 00:12:05, (10:32 AM).
//
// False positive guard. A line such as "Note: the API is slow" matches the
// shape but "Note" is not a speaker. The rule: a candidate name is kept only if
// it appears as a speaker at least twice, OR it is one of at most six distinct
// candidate names in a transcript under 40 non-empty lines. Short meetings
// where each person speaks once are kept; a stray single match in a longer or
// busier transcript is dropped.

// Optional leading timestamp, then the name, then a colon and a space.
const SPEAKER_LINE =
  /^\s*(?:[[(]?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp]\.?\s?[Mm]\.?)?\s*[\])]?\s+)?([A-Z][^:\n]{0,39}?):\s/;

export function detectSpeakers(transcript: string): string[] {
  const lines = transcript.split(/\r?\n/);
  const order: string[] = [];
  const counts = new Map<string, number>();

  for (const line of lines) {
    const match = line.match(SPEAKER_LINE);
    if (!match) continue;
    const name = match[1].trim();
    if (!name) continue;
    if (!counts.has(name)) order.push(name);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  const nonEmptyLines = lines.filter((l) => l.trim().length > 0).length;
  const shortTranscript = order.length <= 6 && nonEmptyLines < 40;

  return order.filter(
    (name) => (counts.get(name) ?? 0) >= 2 || shortTranscript,
  );
}
