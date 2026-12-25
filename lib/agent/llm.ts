import { ChatGroq } from "@langchain/groq";
import { UserError } from "../http";

export const usesDemoReader = () => process.env.DEMO_READER === "true";

/** When Groq says to wait, LangChain waits as long as it was told, then tries again. */
export function chatModel(maxRetries: number) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey)
    throw new UserError("Add GROQ_API_KEY to .env, or set DEMO_READER=true to try the sample documents.", 503);
  return new ChatGroq({
    apiKey,
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    temperature: 0,
    maxRetries,
  });
}

/** Puts the failures someone can act on into words. Anything else is passed on unchanged. */
export function explainFailure(error: unknown): unknown {
  switch ((error as { status?: number } | null)?.status) {
    case 401:
      return new UserError("Groq didn't accept the API key. Check GROQ_API_KEY in .env.", 503);
    case 429:
      return new UserError("Groq's usage limit is reached. Wait a while, then read your documents again.", 503);
    default:
      return error;
  }
}
