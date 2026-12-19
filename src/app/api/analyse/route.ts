import { NextResponse } from "next/server";
import { analyse, AnalysisError } from "@/lib/analyse";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_TRANSCRIPT_CHARS = 60_000;

export async function POST(request: Request) {
  let body: { transcript?: unknown; me?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_BODY", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const transcript = typeof body.transcript === "string" ? body.transcript : "";
  const me = typeof body.me === "string" && body.me.trim() ? body.me.trim() : undefined;

  if (transcript.trim().length === 0) {
    return NextResponse.json(
      { error: "EMPTY_TRANSCRIPT", message: "Paste a transcript before analysing." },
      { status: 400 },
    );
  }
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    return NextResponse.json(
      {
        error: "TRANSCRIPT_TOO_LONG",
        message: `Transcript is ${transcript.length} characters. The limit is ${MAX_TRANSCRIPT_CHARS}.`,
      },
      { status: 400 },
    );
  }

  try {
    const result = await analyse(transcript, me);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const reference =
      error instanceof AnalysisError
        ? error.reference
        : "E-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    console.error(`Analysis failed [${reference}]:`, error);
    return NextResponse.json(
      { error: "ANALYSIS_FAILED", reference },
      { status: 502 },
    );
  }
}
