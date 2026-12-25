import { REPORTS } from "@/lib/reports";

// Loaded only when Sentry is set up, so visitors don't download it for nothing.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  void import("@sentry/nextjs").then((Sentry) =>
    Sentry.init({ ...REPORTS, integrations: (defaults) => defaults.filter(({ name }) => name !== "BrowserSession") }),
  );
}
