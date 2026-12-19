// Core analysis logic. Calls the Anthropic Messages API server side, parses the
// JSON response, and runs server-side validation. Shared by the API route and
// the eval script so both exercise the same path.

import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "./prompt";
import { validateAndAssemble } from "./validate";
import type { AnalyseResponse } from "./types";

const TIMEOUT_MS = 30_000;

export class AnalysisError extends Error {
  reference: string;
  constructor(message: string) {
    super(message);
    this.name = "AnalysisError";
    this.reference = "E-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  }
}

/** Strip optional code fences and parse the first JSON object in the text. */
export function parseModelJson(text: string): unknown {
  let t = text.trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) t = fence[1].trim();
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first === -1 || last === -1 || last < first) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(t.slice(first, last + 1));
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

/** One model call: returns the parsed, pre-validation JSON. */
async function callModelOnce(transcript: string, me?: string): Promise<unknown> {
  const apiKey = requireEnv("ANTHROPIC_API_KEY");
  const model = requireEnv("ANTHROPIC_MODEL");
  const client = new Anthropic({ apiKey, maxRetries: 0 });

  const message = await client.messages.create(
    {
      model,
      max_tokens: 4096,
      system: buildSystemPrompt(me),
      messages: [{ role: "user", content: transcript }],
    },
    { timeout: TIMEOUT_MS },
  );

  const text = message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  return parseModelJson(text);
}

/** Call the model with one retry on error or unparseable JSON. */
export async function callModel(transcript: string, me?: string): Promise<unknown> {
  try {
    return await callModelOnce(transcript, me);
  } catch (first) {
    try {
      return await callModelOnce(transcript, me);
    } catch (second) {
      const err = new AnalysisError(
        `Model call failed after one retry: ${(second as Error).message}`,
      );
      throw err;
    }
  }
}

/** Full pipeline: model call plus server-side validation. */
export async function analyse(
  transcript: string,
  me?: string,
): Promise<AnalyseResponse> {
  const raw = await callModel(transcript, me);
  return validateAndAssemble(raw, transcript, me);
}
