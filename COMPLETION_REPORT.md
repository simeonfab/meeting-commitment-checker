# Meeting Commitment Checker, completion report

Date: 2026-09-27
Branch: claude/meeting-commitment-checker-handoff-ghomy4

## Summary

The MVP is built and runs. It is a single-page Next.js App Router app that
takes a pasted transcript, calls the Anthropic Messages API server side, and
returns four sections: What Changed, Confirmed Commitments, Needs Review,
Excluded Items. Every commitment carries a verbatim evidence quote. Server-side
validation resets any owner or deadline the model cannot support against the
transcript, and recomputes relevance itself rather than trusting the model.

Lint, build and the unit tests pass. The eval ran in dry-run mode because no
ANTHROPIC_API_KEY was present. Live verification is blocked until a key is
supplied. See Blockers.

## Verification evidence

Commands run in this session:

npm run lint: clean, no warnings or errors.
npm test: 16 tests passed across two files (speakers and validate).
npm run build: compiled successfully, both API routes present.
npm run eval: ran three times against all five fixtures, printed the four
metrics and the min-max spread, wrote eval-results/<timestamp>.json.

Endpoint smoke tests against the production server:
GET / returned the page with title Meeting Commitment Checker.
POST /api/analyse with an empty transcript returned 400 EMPTY_TRANSCRIPT.
POST /api/analyse with a transcript and no API key returned 502 ANALYSIS_FAILED
with a short reference code, which is the specified error path.
POST /api/corrections returned 201 and appended one JSON line to
data/corrections.jsonl.

Two unit tests specifically required by the spec pass:
An invented deadline (a date whose tokens are not in the transcript) is reset
to Unknown server side.
A commitment whose evidence is not found in the transcript is moved to Needs
Review with the note "Evidence could not be matched to the transcript".

## Model used

ANTHROPIC_MODEL in .env.example is set to claude-sonnet-5, the current Sonnet
model listed at the Claude models page (verified 2026-09-27, id claude-sonnet-5,
alias claude-sonnet-5). The model name is read from env and is never hard-coded.

## Eval metrics (dry-run, not live-verified)

Per transcript, all five: precision 100 percent, recall 100 percent, owner
accuracy 100 percent, deadline hallucination rate 0.
Overall across three runs: precision 100 percent, recall 100 percent, owner
accuracy 100 percent, deadline hallucination rate 0. Spread is zero because
dry-run input is deterministic.

Read these numbers with care. In dry-run the eval scores hand-authored fixture
responses, so it measures the validation and matching pipeline, not the model's
real extraction accuracy. The fixtures were written to be correct, so 100
percent here means the pipeline preserves correct output, nothing more. Real
precision and recall need a run with a live key. The labels in fixtures/labels
are marked PROVISIONAL and were written by reading the transcripts by hand.
Review them before treating any live metric as real.

## Acceptance criteria status

1. Fixture 01 returns four populated sections. Sectioning verified in dry-run.
   Sub-30-second wall time needs a live key.
2. Speaker selection opens the Mine view; the All toggle shows Yours and Others
   dividers. Implemented.
3. Every commitment card shows a verbatim evidence quote. Guaranteed by the
   server evidence substring check.
4. Unknown owners and deadlines render as dashed Unknown pills; a unit test
   proves an invented deadline is reset. Done.
5. Action and Not an action move items per the locked decisions; Undo works.
   Implemented. See the reason-field note in Deviations.
6. Empty, loading and error states render as specified; Try again re-submits the
   preserved transcript. Implemented.
7. Layout holds at 420px, single column, controls full width on narrow. Built
   with responsive classes.
8. npm run eval runs against all five fixtures and prints the four metrics with
   a three-run spread. Done in dry-run.
9. Lint, build and tests pass. Done.

## Blockers

No ANTHROPIC_API_KEY in the environment. As instructed, everything was built
and the eval ran in dry-run mode against saved fixture responses. Live
verification is blocked. Nothing is stubbed and presented as verified: the
eval output and this report both state clearly that dry-run is not
live-verified.

Smallest prerequisite fix: add ANTHROPIC_API_KEY to .env.local, then run
npm run eval to get live metrics, and paste fixture 01 into the running app to
confirm the sub-30-second end-to-end path.

## Deviations to flag

Branch. The ticket asked for feat/meeting-commitments-mvp from main. This
session was assigned the branch claude/meeting-commitment-checker-handoff-ghomy4
and instructed to develop and push there. Work is on that branch. Rename or
branch off as you prefer before opening a pull request.

Locked decision 3 in Open items. The design board defaults the visible toggle
to All. The locked decision sets Mine as the default when a speaker is selected.
The build follows the locked decision: Mine is the default, All is the toggle.

Reason capture placement. The locked decisions say Action and Not an action
move the item immediately to its new section. A reason field on the original
Needs Review card cannot survive that move, since the card unmounts. The
optional reason field therefore appears on the item in its new home: on the
promoted commitment card, and on the Excluded "Marked by you" row next to Undo.
The correction is posted on the click; saving a reason posts an updated
correction line. This keeps the immediate move and still captures a reason.

Stack versions. Next.js 15.5.26 with React 19 and Tailwind v4 were used, rather
than the latest Next.js 16, for a stable App Router and Tailwind setup. next
lint prints a deprecation notice under Next 15; it is harmless and lint passes.

## Files created

Config and scaffold:
package.json, package-lock.json, tsconfig.json, next.config.mjs,
postcss.config.mjs, .eslintrc.json, .gitignore, .env.example, README.md

App and API:
src/app/layout.tsx, src/app/globals.css, src/app/page.tsx,
src/app/api/analyse/route.ts, src/app/api/corrections/route.ts

Library:
src/lib/types.ts, src/lib/speakers.ts, src/lib/prompt.ts, src/lib/validate.ts,
src/lib/analyse.ts

Components:
src/components/TranscriptInput.tsx, src/components/LoadingPanel.tsx,
src/components/ResultsView.tsx, src/components/WhatChanged.tsx,
src/components/CommitmentCard.tsx, src/components/NeedsReviewCard.tsx,
src/components/ExcludedTable.tsx, src/components/EmptyResult.tsx,
src/components/ErrorPanel.tsx, src/components/Evidence.tsx,
src/components/ReasonCapture.tsx, src/components/badges.tsx

Tests:
src/lib/speakers.test.ts, src/lib/validate.test.ts

Fixtures and eval:
fixtures/transcripts/01-clean.txt, 02-standup.txt, 03-messy.txt,
04-ambiguous.txt, 05-conflicting.txt
fixtures/labels/01.json through 05.json (marked PROVISIONAL)
fixtures/responses/01.json through 05.json (dry-run fixture responses)
scripts/eval.ts

Generated at runtime and gitignored:
data/corrections.jsonl, eval-results/<timestamp>.json

## Not done

Live model verification, blocked on the API key as above. No other scope item
was skipped. Corrections capture (step 7, a stretch) is implemented.
