"use client";

export function TranscriptInput({
  transcript,
  onTranscriptChange,
  me,
  onMeChange,
  speakers,
  onAnalyse,
}: {
  transcript: string;
  onTranscriptChange: (value: string) => void;
  me: string;
  onMeChange: (value: string) => void;
  speakers: string[];
  onAnalyse: () => void;
}) {
  const canAnalyse = transcript.trim().length > 0;

  return (
    <section aria-labelledby="input-heading" className="space-y-4">
      <h2 id="input-heading" className="font-heading text-lg font-semibold">
        Paste a meeting transcript
      </h2>

      <div>
        <label htmlFor="transcript" className="sr-only">
          Meeting transcript
        </label>
        <textarea
          id="transcript"
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-3 font-mono text-sm"
          style={{ minHeight: "236px" }}
          placeholder="Sarah: I'll send the revised budget by Friday.&#10;Tom: Great, thanks."
        />
        <p className="mt-1 text-sm text-[var(--muted)]">
          Plain text. One meeting at a time. Nothing is saved.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label
            htmlFor="me"
            className="block font-heading text-sm font-medium text-[var(--secondary)]"
          >
            I am
          </label>
          <select
            id="me"
            value={me}
            onChange={(e) => onMeChange(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--card-border)] bg-[var(--card)] px-3 py-2 text-sm sm:w-64"
          >
            <option value="">Not sure / not listed</option>
            {speakers.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onAnalyse}
          disabled={!canAnalyse}
          className="w-full rounded-md px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto"
          style={{ background: "var(--primary)" }}
        >
          Analyse Meeting
        </button>
      </div>
    </section>
  );
}
