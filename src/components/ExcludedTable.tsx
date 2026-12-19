"use client";

import type { ExcludedItem } from "@/lib/types";
import { ReasonCapture } from "./ReasonCapture";

export function ExcludedTable({
  items,
  expanded,
  onToggle,
  onUndo,
  onSaveReason,
}: {
  items: ExcludedItem[];
  expanded: boolean;
  onToggle: () => void;
  onUndo: (id: string) => void;
  onSaveReason: (id: string, reason: string) => void;
}) {
  return (
    <section aria-labelledby="excluded-heading">
      <h3 id="excluded-heading" className="sr-only">
        Excluded Items
      </h3>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="excluded-panel"
        className="flex w-full items-center justify-between rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-4 py-3 text-left"
      >
        <span className="font-heading text-sm font-semibold text-[var(--ink)]">
          Excluded Items ({items.length})
        </span>
        <span aria-hidden="true" className="text-[var(--muted)]">
          {expanded ? "–" : "+"}
        </span>
      </button>

      {expanded && (
        <div
          id="excluded-panel"
          className="mt-2 overflow-x-auto rounded-lg border border-[var(--card-border)]"
        >
          {items.length === 0 ? (
            <p className="p-4 text-sm text-[var(--muted)]">Nothing excluded.</p>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--card-border)] bg-[#efeee9]">
                  <th className="p-3 font-heading font-semibold">Statement</th>
                  <th className="p-3 font-heading font-semibold">Classification</th>
                  <th className="p-3 font-heading font-semibold">Why excluded</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[var(--card-border)] align-top last:border-0"
                  >
                    <td className="p-3 font-mono text-[var(--secondary)]">
                      {item.statement}
                    </td>
                    <td className="p-3">{item.classification}</td>
                    <td className="p-3 text-[var(--secondary)]">
                      {item.reason}
                      {item.classification === "Marked by you" && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => onUndo(item.id)}
                            className="text-xs font-medium text-[var(--primary)] underline"
                          >
                            Undo
                          </button>
                          <ReasonCapture
                            onSave={(reason) => onSaveReason(item.id, reason)}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
