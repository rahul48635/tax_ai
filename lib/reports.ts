import type { ErrorEvent, EventHint } from "@sentry/nextjs";

// Error reports go to another company, and this app holds tax data. So a report says what broke and
// where in the code, and nothing about whose return it was. This file runs on the server and in the browser.

const HIDDEN = "Message left out, because it could quote a document";
/** These describe the code. Any other message can hold someone's data. */
const SAFE = ["TypeError", "ReferenceError", "RangeError"];

const pathOf = (url?: string) => (url && URL.canParse(url, "http://x") ? new URL(url, "http://x").pathname : undefined);

/** Builds the report again from a short list of harmless parts, so that nothing new can slip through. */
export function withoutPersonalData(event: ErrorEvent, hint: EventHint = {}): ErrorEvent {
  // The useful code is often on the error underneath, for example when the database can't be reached.
  const error = hint.originalException as { code?: unknown; status?: unknown; cause?: { code?: unknown } } | null | undefined;
  const code = error?.code ?? error?.cause?.code, status = error?.status;
  const { runtime, os, browser } = event.contexts ?? {};
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    dist: event.dist,
    debug_meta: event.debug_meta, // links the code to its source maps
    transaction: event.transaction?.split("?")[0],
    request: { url: pathOf(event.request?.url) },
    contexts: { ...(runtime && { runtime }), ...(os && { os }), ...(browser && { browser }) },
    tags: {
      ...(typeof code === "string" && /^[\w-]{1,40}$/.test(code) && { code }), // such as ECONNREFUSED
      ...(typeof status === "number" && { status }), // such as 429 from Groq
    },
    exception: {
      values: event.exception?.values?.map(({ type, value, mechanism, stacktrace }) => ({
        type,
        value: SAFE.includes(type ?? "") ? value : HIDDEN,
        mechanism: mechanism && { type: mechanism.type, handled: mechanism.handled },
        stacktrace: stacktrace && {
          frames: stacktrace.frames?.map(({ filename, module, function: name, lineno, colno, in_app, pre_context, context_line, post_context }) => ({ filename, module, function: name, lineno, colno, in_app, pre_context, context_line, post_context })),
        },
      })),
    },
  };
}

export const REPORTS = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  beforeSend: withoutPersonalData,
  beforeBreadcrumb: () => null, // clicks and requests can name files and people
  // Most of these are on by default. Off here as well, so the data isn't collected in the first place.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
    genAI: { inputs: false, outputs: false },
  },
};
