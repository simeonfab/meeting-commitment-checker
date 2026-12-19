export function LoadingPanel() {
  return (
    <section
      aria-live="polite"
      className="rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-6 text-center"
    >
      <div
        className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--card-border)]"
        style={{ borderTopColor: "var(--primary)" }}
        aria-hidden="true"
      />
      <h2 className="mt-4 font-heading text-lg font-semibold">
        Analysing meeting
      </h2>
      <ol className="mx-auto mt-4 max-w-sm space-y-2 text-left text-sm">
        <li className="text-[var(--secondary)]">
          <span aria-hidden="true">{"✓ "}</span>Transcript received
        </li>
        <li className="font-medium text-[var(--ink)]">
          <span aria-hidden="true">{"→ "}</span>Extracting commitments and
          evidence
        </li>
        <li className="text-[var(--muted)]">
          <span aria-hidden="true">{"○ "}</span>Sorting confirmed, needs
          review and excluded
        </li>
      </ol>
    </section>
  );
}
