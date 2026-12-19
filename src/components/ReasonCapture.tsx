"use client";

import { useState } from "react";

/**
 * Optional single-line reason field that appears after a Needs Review decision.
 * It sits on the item in its new section. Saving posts an updated correction.
 */
export function ReasonCapture({
  onSave,
}: {
  onSave: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <p className="mt-2 text-xs text-[var(--muted)]">Reason saved.</p>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Optional: why? (single line)"
        aria-label="Reason for your decision"
        className="min-w-0 flex-1 rounded-md border border-[var(--card-border)] px-2 py-1 text-sm"
      />
      <button
        type="button"
        onClick={() => {
          onSave(reason.trim());
          setSaved(true);
        }}
        disabled={reason.trim().length === 0}
        className="rounded-md border border-[var(--card-border)] px-3 py-1 text-sm font-medium disabled:opacity-50"
      >
        Save reason
      </button>
    </div>
  );
}
