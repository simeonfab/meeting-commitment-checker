"use client";

import { useMemo, useRef, useState } from "react";
import { detectSpeakers } from "@/lib/speakers";
import type {
  AnalyseResponse,
  Commitment,
  Correction,
  ReviewItem,
} from "@/lib/types";
import { TranscriptInput } from "@/components/TranscriptInput";
import { LoadingPanel } from "@/components/LoadingPanel";
import { ResultsView } from "@/components/ResultsView";
import { EmptyResult } from "@/components/EmptyResult";
import { ErrorPanel } from "@/components/ErrorPanel";
import { ExcludedTable } from "@/components/ExcludedTable";

type Status = "idle" | "loading" | "results" | "empty" | "error";

function postCorrection(
  partial: Omit<Correction, "aiClassification" | "createdAt">,
) {
  const body: Correction = {
    ...partial,
    aiClassification: "needs_review",
    createdAt: new Date().toISOString(),
  };
  // Fire and forget. Corrections capture must never block the UI.
  void fetch("/api/corrections", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

export default function Home() {
  const [transcript, setTranscript] = useState("");
  const [me, setMe] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AnalyseResponse | null>(null);
  const [errorRef, setErrorRef] = useState("");
  const [runId, setRunId] = useState(0);
  const [excludedExpanded, setExcludedExpanded] = useState(false);

  // Original review items kept so a "Marked by you" exclusion can be undone.
  const restoreMap = useRef<Map<string, ReviewItem>>(new Map());

  const speakers = useMemo(() => detectSpeakers(transcript), [transcript]);

  async function runAnalyse() {
    if (transcript.trim().length === 0) return;
    setStatus("loading");
    setExcludedExpanded(false);
    restoreMap.current.clear();
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript, me: me || undefined }),
      });
      if (!res.ok) {
        let reference = "";
        try {
          const data = await res.json();
          reference = typeof data.reference === "string" ? data.reference : "";
        } catch {
          reference = "";
        }
        setErrorRef(reference);
        setStatus("error");
        return;
      }
      const data: AnalyseResponse = await res.json();
      setResult(data);
      setRunId((n) => n + 1);
      const isEmpty =
        data.commitments.length === 0 && data.needsReview.length === 0;
      setStatus(isEmpty ? "empty" : "results");
    } catch {
      setErrorRef("");
      setStatus("error");
    }
  }

  function backToInput() {
    setStatus("idle");
  }

  function handleAction(item: ReviewItem) {
    setResult((prev) => {
      if (!prev) return prev;
      const promoted: Commitment = {
        id: crypto.randomUUID(),
        action: item.possibleAction,
        owner: "Unknown",
        deadline: "Unknown",
        evidence: item.evidence,
        evidenceStrength: "confirmed_by_user",
        relevance: "unknown",
      };
      return {
        ...prev,
        commitments: [...prev.commitments, promoted],
        needsReview: prev.needsReview.filter((r) => r.id !== item.id),
      };
    });
    postCorrection({
      originalText: item.possibleAction,
      userClassification: "action",
      supportingContext: item.evidence,
    });
  }

  function handleNotAnAction(item: ReviewItem) {
    const excludedId = crypto.randomUUID();
    restoreMap.current.set(excludedId, item);
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        excluded: [
          ...prev.excluded,
          {
            id: excludedId,
            statement: item.evidence,
            classification: "Marked by you",
            reason: "You marked this as not an action.",
          },
        ],
        needsReview: prev.needsReview.filter((r) => r.id !== item.id),
      };
    });
    setExcludedExpanded(true);
    postCorrection({
      originalText: item.possibleAction,
      userClassification: "not_an_action",
      supportingContext: item.evidence,
    });
  }

  function handleUndoExcluded(id: string) {
    const original = restoreMap.current.get(id);
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        excluded: prev.excluded.filter((e) => e.id !== id),
        needsReview: original
          ? [...prev.needsReview, original]
          : prev.needsReview,
      };
    });
    restoreMap.current.delete(id);
  }

  function handleSaveCommitmentReason(id: string, reason: string) {
    const c = result?.commitments.find((x) => x.id === id);
    if (!c) return;
    postCorrection({
      originalText: c.action,
      userClassification: "action",
      supportingContext: c.evidence,
      reason,
    });
  }

  function handleSaveExcludedReason(id: string, reason: string) {
    const e = result?.excluded.find((x) => x.id === id);
    if (!e) return;
    postCorrection({
      originalText: e.statement,
      userClassification: "not_an_action",
      supportingContext: e.statement,
      reason,
    });
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="font-heading text-2xl font-bold text-[var(--ink)]">
        Meeting Commitment Checker
      </h1>
      <p className="mt-1 text-sm text-[var(--secondary)]">
        Evidence-backed commitments from a pasted transcript. It never invents
        an owner or a deadline.
      </p>

      <div className="mt-8">
        {status === "idle" && (
          <TranscriptInput
            transcript={transcript}
            onTranscriptChange={setTranscript}
            me={me}
            onMeChange={setMe}
            speakers={speakers}
            onAnalyse={runAnalyse}
          />
        )}

        {status === "loading" && <LoadingPanel />}

        {status === "error" && (
          <ErrorPanel
            reference={errorRef}
            onTryAgain={runAnalyse}
            onEdit={backToInput}
          />
        )}

        {status === "empty" && result && (
          <div className="space-y-8">
            <EmptyResult
              excludedCount={result.excluded.length}
              onEdit={backToInput}
              onViewExcluded={() => setExcludedExpanded(true)}
            />
            <ExcludedTable
              items={result.excluded}
              expanded={excludedExpanded}
              onToggle={() => setExcludedExpanded((v) => !v)}
              onUndo={handleUndoExcluded}
              onSaveReason={handleSaveExcludedReason}
            />
          </div>
        )}

        {status === "results" && result && (
          <ResultsView
            key={runId}
            result={result}
            me={me}
            excludedExpanded={excludedExpanded}
            onToggleExcluded={() => setExcludedExpanded((v) => !v)}
            onAction={handleAction}
            onNotAnAction={handleNotAnAction}
            onUndoExcluded={handleUndoExcluded}
            onSaveCommitmentReason={handleSaveCommitmentReason}
            onSaveExcludedReason={handleSaveExcludedReason}
            onNewMeeting={backToInput}
          />
        )}
      </div>
    </main>
  );
}
