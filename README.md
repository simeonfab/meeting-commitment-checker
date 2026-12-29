# Meeting Commitment Checker

Paste a meeting transcript. Get back what changed, who committed to what, and what needs a human to check.

Every commitment carries a word-for-word quote from the transcript as evidence. The app never invents an owner or a deadline. If the transcript doesn't say it, the result doesn't either.

I wrote about what these checks catch and what they miss in [Grounding: why a real quote doesn't stop AI hallucinations](https://simeonfab.com/writing/grounding/).

## What you see

| Section | Meaning |
|---|---|
| What Changed | Decisions and changes of direction |
| Confirmed Commitments | Owner, action and deadline, each with its quote |
| Needs Review | Commitments with a missing owner or a vague deadline |
| Excluded Items | Things that sounded like commitments and were ruled out, with the reason |

## The eval

`npm run eval` runs five labelled transcripts (clean, stand-up, messy, ambiguous, conflicting) and reports precision, recall, owner accuracy and deadline hallucination rate. Without an API key it runs against saved responses and marks the result as not live-verified.

## Run it

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev
```

Next.js, TypeScript, Tailwind. One server route calls Claude. No database, and transcripts are never stored.

Built by [Simeon Fabowale-Makinde](https://simeonfab.com).
