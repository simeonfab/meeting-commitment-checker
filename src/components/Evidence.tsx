"use client";

import { useState } from "react";

// Quotes short enough to fit show in full with no control. Longer quotes clamp
// to two lines with a Show full quote / Hide control.
const SHORT_QUOTE_CHARS = 120;

export function Evidence({ quote }: { quote: string }) {
  const [expanded, setExpanded] = useState(false);
  const isShort = quote.length <= SHORT_QUOTE_CHARS;

  return (
    <div>
      <blockquote
        className="font-mono text-sm text-[var(--secondary)]"
        style={
          !isShort && !expanded
            ? {
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }
            : undefined
        }
      >
        {quote}
      </blockquote>
      {!isShort && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs font-medium text-[var(--primary)] underline"
          aria-expanded={expanded}
        >
          {expanded ? "Hide quote" : "Show full quote"}
        </button>
      )}
    </div>
  );
}
