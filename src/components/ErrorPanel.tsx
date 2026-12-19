export function ErrorPanel({
  reference,
  onTryAgain,
  onEdit,
}: {
  reference: string;
  onTryAgain: () => void;
  onEdit: () => void;
}) {
  return (
    <section
      role="alert"
      className="rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-6 text-center"
    >
      <h2 className="font-heading text-lg font-semibold">Analysis failed</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--secondary)]">
        Something went wrong while analysing the transcript. Your text is still
        here, nothing was lost. Try again in a moment.
      </p>
      <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onTryAgain}
          className="rounded-md px-4 py-2 text-sm font-semibold text-white"
          style={{ background: "var(--primary)" }}
        >
          Try again
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-md border border-[var(--card-border)] px-4 py-2 text-sm font-medium"
        >
          Edit transcript
        </button>
      </div>
      {reference && (
        <p className="mt-4 font-mono text-xs text-[var(--muted)]">
          Reference: {reference}
        </p>
      )}
    </section>
  );
}
