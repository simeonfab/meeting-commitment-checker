"use client";

import type { ReviewItem } from "@/lib/types";
import { Evidence } from "./Evidence";

export function NeedsReviewCard({
  item,
  onAction,
  onNotAnAction,
}: {
  item: ReviewItem;
  onAction: (item: ReviewItem) => void;
  onNotAnAction: (item: ReviewItem) => void;
}) {
  return (
    <article className="rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-4">
      <h4 className="font-heading text-base font-semibold text-[var(--ink)]">
        {item.possibleAction}
      </h4>
      <p className="mt-1 text-sm text-[var(--secondary)]">{item.note}</p>

      <div className="mt-3">
        <Evidence quote={item.evidence} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onAction(item)}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
          style={{ background: "var(--primary)" }}
        >
          Action
        </button>
        <button
          type="button"
          onClick={() => onNotAnAction(item)}
          className="rounded-md border border-[var(--card-border)] px-3 py-1.5 text-sm font-medium text-[var(--ink)]"
        >
          Not an action
        </button>
      </div>
    </article>
  );
}
