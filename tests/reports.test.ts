import type { ErrorEvent } from "@sentry/nextjs";
import { expect, it } from "vitest";
import { withoutPersonalData } from "@/lib/reports";

it("keeps personal data out of error reports", () => {
  const event = {
    type: undefined,
    message: "Asha Example",
    transaction: "GET /filing?pan=ABCPE1234F",
    server_name: "asha-laptop",
    user: { id: "1", email: "asha@example.com", ip_address: "10.1.2.3" },
    request: { url: "http://localhost:3000/api/ask?pan=ABCPE1234F", headers: { cookie: "session=secret" }, cookies: { session: "secret" }, data: "salary 1450000", query_string: "pan=ABCPE1234F" },
    breadcrumbs: [{ message: "Remove asha-form16.pdf" }],
    extra: { figures: 1450000 },
    contexts: { runtime: { name: "node" }, state: { state: { value: { salary: 1450000 } } } },
    tags: { email: "asha@example.com" },
    exception: {
      values: [
        { type: "SyntaxError", value: 'Unexpected token in "Gross salary 1450000"', stacktrace: { frames: [{ filename: "app/x.ts", lineno: 7, vars: { pan: "ABCPE1234F" } }] } },
        { type: "TypeError", value: "Cannot read properties of undefined (reading 'amount')" },
      ],
    },
  } as unknown as ErrorEvent;
  const report = withoutPersonalData(event, { originalException: { code: "ECONNREFUSED", status: 429, detail: "Key (email)=(asha@example.com)" } });

  expect(JSON.stringify(report)).not.toMatch(/asha|ABCPE1234F|1450000|secret|10\.1\.2\.3/i);
  // What is left still says where to look.
  expect(report.exception?.values?.[0]).toMatchObject({ type: "SyntaxError", stacktrace: { frames: [{ filename: "app/x.ts", lineno: 7 }] } });
  expect(report.exception?.values?.[1].value).toContain("reading 'amount'");
  expect(report).toMatchObject({ transaction: "GET /filing", request: { url: "/api/ask" }, tags: { code: "ECONNREFUSED", status: 429 } });
});
