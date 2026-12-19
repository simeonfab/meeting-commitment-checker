export function EmptyResult({
  excludedCount,
  onEdit,
  onViewExcluded,
}: {
  excludedCount: number;
  onEdit: () => void;
  onViewExcluded: () => void;
}) {
  return (
    <section className="rounded-lg border border-[var(--card-border)] bg-[var(--card)] p-6 text-center">
      <h2 className="font-heading text-lg font-semibold">No commitments found</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--secondary)]">
        We read the transcript and found nothing we could confirm as a
        commitment, and nothing ambiguous enough to send for review. This can
        happen with notes that record information or discussion but no agreed
        next steps.
      </p>
      <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onEdit}
          className="rounded-md px-4 py-2 text-sm font-semibold text-white"
          style={{ background: "var(--primary)" }}
        >
          Edit transcript
        </button>
        <button
          type="button"
          onClick={onViewExcluded}
          className="rounded-md border border-[var(--card-border)] px-4 py-2 text-sm font-medium"
        >
          View excluded items ({excludedCount})
        </button>
      </div>
    </section>
  );
}
