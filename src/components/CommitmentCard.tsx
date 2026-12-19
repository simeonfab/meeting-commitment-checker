import type { Commitment } from "@/lib/types";
import { Evidence } from "./Evidence";
import { MineChip, StrengthBadge, ValueOrUnknown } from "./badges";
import { ReasonCapture } from "./ReasonCapture";

export function CommitmentCard({
  commitment,
  onSaveReason,
}: {
  commitment: Commitment;
  /** Present only for items the user just promoted, to capture an optional reason. */
  onSaveReason?: (reason: string) => void;
}) {
  const isMine = commitment.relevance === "mine";

  return (
    <article
      className="rounded-lg bg-[var(--card)] p-4"
      style={
        isMine
          ? { border: "2px solid var(--ink)", background: "var(--mine-bg)" }
          : { border: "1px solid var(--card-border)" }
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {isMine && <MineChip />}
        <StrengthBadge strength={commitment.evidenceStrength} />
      </div>

      <h4 className="mt-2 font-heading text-base font-semibold text-[var(--ink)]">
        {commitment.action}
      </h4>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <ValueOrUnknown label="Owner" value={commitment.owner} />
        <ValueOrUnknown label="Deadline" value={commitment.deadline} />
      </div>

      <div className="mt-3">
        <Evidence quote={commitment.evidence} />
      </div>

      {onSaveReason && <ReasonCapture onSave={onSaveReason} />}
    </article>
  );
}
