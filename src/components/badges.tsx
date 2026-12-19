import type { EvidenceStrength } from "@/lib/types";

const STRENGTH_META: Record<
  EvidenceStrength,
  { label: string; icon: string; style: React.CSSProperties }
> = {
  explicit: {
    label: "Explicit",
    icon: "✓", // check
    style: {
      background: "var(--explicit-bg)",
      color: "var(--explicit-text)",
      border: "1px solid var(--explicit-text)",
    },
  },
  strongly_implied: {
    label: "Strongly implied",
    icon: "≈", // approx, paired with a dashed ring
    style: {
      background: "var(--implied-bg)",
      color: "var(--implied-text)",
      border: "1px dashed var(--implied-text)",
    },
  },
  confirmed_by_user: {
    label: "Confirmed by you",
    icon: "✓",
    style: {
      background: "var(--confirmed-bg)",
      color: "var(--confirmed-text)",
      border: "1px solid var(--confirmed-bg)",
    },
  },
};

export function StrengthBadge({ strength }: { strength: EvidenceStrength }) {
  const meta = STRENGTH_META[strength];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium font-heading"
      style={meta.style}
    >
      <span aria-hidden="true">{meta.icon}</span>
      <span>{meta.label}</span>
    </span>
  );
}

export function MineChip() {
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold font-heading"
      style={{ background: "var(--ink)", color: "#fff" }}
    >
      Mine
    </span>
  );
}

/**
 * Renders a value or a dashed "Unknown" pill. Never blank, never a placeholder
 * like TBD, never a guessed value.
 */
export function ValueOrUnknown({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const isUnknown = value === "Unknown";
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-[var(--muted)]">{label}:</span>
      {isUnknown ? (
        <span
          className="rounded-full border border-dashed px-2 py-0.5 text-xs text-[var(--secondary)]"
          style={{ borderColor: "var(--muted)" }}
        >
          Unknown
        </span>
      ) : (
        <span className="font-medium text-[var(--ink)]">{value}</span>
      )}
    </span>
  );
}
