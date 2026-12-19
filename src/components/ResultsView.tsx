"use client";

import { useState } from "react";
import type { AnalyseResponse, ReviewItem } from "@/lib/types";
import { CommitmentCard } from "./CommitmentCard";
import { NeedsReviewCard } from "./NeedsReviewCard";
import { ExcludedTable } from "./ExcludedTable";
import { WhatChanged } from "./WhatChanged";

function Divider({ label }: { label: string }) {
  return (
    <h4 className="mt-4 mb-2 font-heading text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
      {label}
    </h4>
  );
}

export function ResultsView({
  result,
  me,
  excludedExpanded,
  onToggleExcluded,
  onAction,
  onNotAnAction,
  onUndoExcluded,
  onSaveCommitmentReason,
  onSaveExcludedReason,
  onNewMeeting,
}: {
  result: AnalyseResponse;
  me: string;
  excludedExpanded: boolean;
  onToggleExcluded: () => void;
  onAction: (item: ReviewItem) => void;
  onNotAnAction: (item: ReviewItem) => void;
  onUndoExcluded: (id: string) => void;
  onSaveCommitmentReason: (id: string, reason: string) => void;
  onSaveExcludedReason: (id: string, reason: string) => void;
  onNewMeeting: () => void;
}) {
  const hasMe = me !== "";
  const [view, setView] = useState<"mine" | "all">(hasMe ? "mine" : "all");

  const mine = result.commitments.filter((c) => c.relevance === "mine");
  const others = result.commitments.filter((c) => c.relevance !== "mine");

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[var(--secondary)]">
          {result.speakers.length} speaker
          {result.speakers.length === 1 ? "" : "s"} detected
          {hasMe ? ` · you are ${me}` : ""}
        </p>
        <button
          type="button"
          onClick={onNewMeeting}
          className="rounded-md border border-[var(--card-border)] px-3 py-1.5 text-sm font-medium"
        >
          New meeting
        </button>
      </header>

      <WhatChanged items={result.whatChanged} />

      <section aria-labelledby="confirmed-heading" className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3
            id="confirmed-heading"
            className="font-heading text-lg font-semibold text-[var(--ink)]"
          >
            Confirmed Commitments
          </h3>
          {hasMe && (
            <div
              className="inline-flex overflow-hidden rounded-md border border-[var(--card-border)]"
              role="group"
              aria-label="Filter commitments"
            >
              <button
                type="button"
                aria-pressed={view === "mine"}
                onClick={() => setView("mine")}
                className="px-3 py-1.5 text-sm font-medium"
                style={
                  view === "mine"
                    ? { background: "var(--ink)", color: "#fff" }
                    : undefined
                }
              >
                Mine
              </button>
              <button
                type="button"
                aria-pressed={view === "all"}
                onClick={() => setView("all")}
                className="px-3 py-1.5 text-sm font-medium"
                style={
                  view === "all"
                    ? { background: "var(--ink)", color: "#fff" }
                    : undefined
                }
              >
                All
              </button>
            </div>
          )}
        </div>

        {result.commitments.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No confirmed commitments.</p>
        ) : !hasMe ? (
          <div className="space-y-3">
            {result.commitments.map((c) => (
              <CommitmentCard
                key={c.id}
                commitment={c}
                onSaveReason={
                  c.evidenceStrength === "confirmed_by_user"
                    ? (reason) => onSaveCommitmentReason(c.id, reason)
                    : undefined
                }
              />
            ))}
          </div>
        ) : view === "mine" ? (
          <div>
            <Divider label={`Yours (${mine.length})`} />
            {mine.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                No commitments assigned to you. Switch to All to see the rest.
              </p>
            ) : (
              <div className="space-y-3">
                {mine.map((c) => (
                  <CommitmentCard
                    key={c.id}
                    commitment={c}
                    onSaveReason={
                      c.evidenceStrength === "confirmed_by_user"
                        ? (reason) => onSaveCommitmentReason(c.id, reason)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <Divider label={`Yours (${mine.length})`} />
            <div className="space-y-3">
              {mine.map((c) => (
                <CommitmentCard
                  key={c.id}
                  commitment={c}
                  onSaveReason={
                    c.evidenceStrength === "confirmed_by_user"
                      ? (reason) => onSaveCommitmentReason(c.id, reason)
                      : undefined
                  }
                />
              ))}
            </div>
            <Divider label={`Others (${others.length})`} />
            <div className="space-y-3">
              {others.map((c) => (
                <CommitmentCard
                  key={c.id}
                  commitment={c}
                  onSaveReason={
                    c.evidenceStrength === "confirmed_by_user"
                      ? (reason) => onSaveCommitmentReason(c.id, reason)
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="review-heading" className="space-y-3">
        <h3
          id="review-heading"
          className="font-heading text-lg font-semibold text-[var(--ink)]"
        >
          Needs Review
        </h3>
        <p className="text-sm text-[var(--secondary)]">
          Possible commitments we could not classify with confidence. You
          decide. Marking Action moves an item up to Confirmed. Not an action
          files it under Excluded.
        </p>
        {result.needsReview.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Nothing to review.</p>
        ) : (
          <div className="space-y-3">
            {result.needsReview.map((item) => (
              <NeedsReviewCard
                key={item.id}
                item={item}
                onAction={onAction}
                onNotAnAction={onNotAnAction}
              />
            ))}
          </div>
        )}
      </section>

      <ExcludedTable
        items={result.excluded}
        expanded={excludedExpanded}
        onToggle={onToggleExcluded}
        onUndo={onUndoExcluded}
        onSaveReason={onSaveExcludedReason}
      />

      <details className="text-sm">
        <summary className="cursor-pointer font-heading font-medium text-[var(--secondary)]">
          Validation log ({result.validationLog.length})
        </summary>
        {result.validationLog.length === 0 ? (
          <p className="mt-2 text-[var(--muted)]">No overrides. Model output passed validation as is.</p>
        ) : (
          <ul className="mt-2 space-y-1 font-mono text-xs text-[var(--secondary)]">
            {result.validationLog.map((entry, i) => (
              <li key={i}>{entry}</li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
