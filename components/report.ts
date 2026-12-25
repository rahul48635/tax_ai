/** Reports an error from the browser, when Sentry is set up. */
export function report(error: unknown) {
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
}
