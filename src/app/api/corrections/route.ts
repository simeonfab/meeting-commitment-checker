import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Correction } from "@/lib/types";

export const runtime = "nodejs";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "corrections.jsonl");

export async function POST(request: Request) {
  let body: Partial<Correction>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  if (
    typeof body.originalText !== "string" ||
    (body.userClassification !== "action" &&
      body.userClassification !== "not_an_action") ||
    typeof body.supportingContext !== "string"
  ) {
    return NextResponse.json({ error: "INVALID_CORRECTION" }, { status: 400 });
  }

  const record: Correction = {
    originalText: body.originalText,
    aiClassification: "needs_review",
    userClassification: body.userClassification,
    supportingContext: body.supportingContext,
    reason: typeof body.reason === "string" ? body.reason : undefined,
    createdAt:
      typeof body.createdAt === "string"
        ? body.createdAt
        : new Date().toISOString(),
  };

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.appendFile(FILE, JSON.stringify(record) + "\n", "utf8");
  } catch (error) {
    console.error("Failed to append correction:", error);
    return NextResponse.json({ error: "WRITE_FAILED" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
