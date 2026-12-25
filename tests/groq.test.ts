// Runs the real LangChain and Groq client code against a stand-in server.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { answerQuestion } from "@/lib/agent/explain";
import { createModelReader, splitText, toFindings } from "@/lib/agent/extract";
import type { SourceDocument } from "@/lib/documents";

interface GroqRequest {
  messages: { role: string; content: string }[];
  response_format: { type: string; json_schema: { strict: boolean; schema: { required: string[]; additionalProperties: boolean } } };
}
let server: Server;
let requests: GroqRequest[] = [];
let replies: { status: number; body?: unknown; retryAfter?: string }[] = [];

beforeAll(async () => {
  server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    requests.push(JSON.parse(raw));
    const reply = replies.shift() ?? { status: 200, body: { figures: [] } };
    res.writeHead(reply.status, { "content-type": "application/json", ...(reply.retryAfter && { "retry-after": reply.retryAfter }) });
    res.end(JSON.stringify(
      reply.status === 200
        ? { id: "1", object: "chat.completion", created: 1, model: "m", choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content: JSON.stringify(reply.body) } }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }
        : { error: { message: "refused", code: "refused" } },
    ));
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  process.env.GROQ_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.GROQ_API_KEY = "test";
});
afterAll(() => server.close());
beforeEach(() => { requests = []; replies = []; });

const doc: SourceDocument = { id: "d", name: "f16.pdf", kind: "form16", text: "Gross salary: 9,00,000 for the year" };
const figure = { figures: [{ field: "grossSalary", amount: 900000, quote: "Gross salary: 9,00,000" }] };

it("asks for strict JSON and reads the reply", async () => {
  replies = [{ status: 200, body: figure }];
  const [finding] = toFindings(await createModelReader()(doc, async () => {}), doc);
  expect(finding).toMatchObject({ field: "grossSalary", amount: 900_000, grounded: true });
  const { strict, schema } = requests[0].response_format.json_schema;
  expect({ strict, ...schema }).toMatchObject({ strict: true, required: ["figures"], additionalProperties: false });
});

it("waits when Groq says so, then carries on", async () => {
  replies = [{ status: 429, retryAfter: "2" }, { status: 200, body: figure }];
  const start = Date.now();
  expect((await createModelReader()(doc, async () => {})).figures).toHaveLength(1);
  expect(Date.now() - start).toBeGreaterThanOrEqual(1_900);
}, 15_000);

it("explains a rejected API key instead of retrying it", async () => {
  replies = [{ status: 401 }];
  await expect(createModelReader()(doc, async () => {})).rejects.toThrow("Check GROQ_API_KEY");
  expect(requests).toHaveLength(1);
});

it("splits a long document so nothing is lost, and reports progress for each part", async () => {
  const lines = Array.from({ length: 1_500 }, (_, i) => `Line ${i}: ${i * 7}`);
  const parts = splitText(lines.join("\n"));
  expect(Math.max(...parts.map((p) => p.length))).toBeLessThanOrEqual(9_000);
  expect(lines.every((line) => parts.some((p) => p.includes(line)))).toBe(true);
  const progress = vi.fn(async () => {});
  await createModelReader()({ ...doc, text: lines.join("\n") }, progress);
  expect(progress).toHaveBeenCalledTimes(parts.length);
  expect(requests).toHaveLength(parts.length);
});

it("falls back to the rule note when an answer contains an invented number", async () => {
  replies = [{ status: 200, body: { answer: "You can claim ₹9,99,999.", sourceIds: ["80c"] } }];
  expect((await answerQuestion("What is the 80C limit?", true)).text).toContain("₹1,50,000");
});
