import * as Sentry from "@sentry/nextjs";
import { REPORTS } from "@/lib/reports";

/** Next.js runs this once when the server starts. Without a Sentry address, nothing is ever sent. */
export function register() {
  if (REPORTS.dsn && process.env.NEXT_RUNTIME === "nodejs") Sentry.init(REPORTS);
}

/** Errors that no route has handled, such as a page that can't load. */
export const onRequestError = Sentry.captureRequestError;
