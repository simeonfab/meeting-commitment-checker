export function WhatChanged({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="what-changed-heading">
      <h3
        id="what-changed-heading"
        className="font-heading text-sm font-semibold uppercase tracking-wide text-[var(--muted)]"
      >
        What Changed
      </h3>
      <div className="mt-2 rounded-lg border border-[var(--card-border)] bg-[#efeee9] p-4">
        <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--secondary)]">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
