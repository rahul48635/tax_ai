import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { currentUserId } from "./auth";

/** An error whose message is safe to show to the user. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Runs a handler for the signed-in user and hides unexpected errors. */
export async function forUser(fn: (userId: string) => Promise<unknown>) {
  try {
    const userId = await currentUserId();
    if (!userId) throw new UserError("Sign in to continue.", 401);
    return Response.json((await fn(userId)) ?? { ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof UserError)
    return Response.json({ error: error.message }, { status: error.status });
  // The name only: messages can quote the user's documents.
  console.error("Request failed:", error instanceof Error ? error.name : "unknown");
  if (process.env.NODE_ENV !== "production") console.error(error);
  Sentry.captureException(error); // see lib/reports.ts for what is left out
  after(() => Sentry.flush(2_000)); // a serverless host may stop as soon as the answer is sent
  return Response.json(
    { error: "That didn't work. Nothing was submitted. Try again in a moment." },
    { status: 500 },
  );
}
