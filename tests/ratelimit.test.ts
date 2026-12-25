import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { allow } from "@/lib/ratelimit";

const REDIS_URL = process.env.REDIS_URL;
const shared = globalThis as { taxaiRedis?: { client: { destroy(): void } } };
const close = () => {
  shared.taxaiRedis?.client.destroy();
  delete shared.taxaiRedis;
};
beforeEach(close);
afterAll(() => {
  close();
  vi.unstubAllEnvs();
});

async function usesUpThree() {
  const key = `test:${randomUUID()}`;
  for (let i = 0; i < 3; i++) expect(await allow(key, 3, 400)).toBe(true);
  expect(await allow(key, 3, 400)).toBe(false);
  expect(await allow(`${key}:someone-else`, 3, 400)).toBe(true);
  await new Promise((done) => setTimeout(done, 450));
  expect(await allow(key, 3, 400)).toBe(true); // a new window
}

it("counts in this process when Redis isn't set up", async () => {
  vi.stubEnv("REDIS_URL", "");
  await usesUpThree();
});

it("still limits when Redis can't be reached", async () => {
  vi.stubEnv("REDIS_URL", "redis://127.0.0.1:1");
  vi.spyOn(console, "error").mockImplementation(() => {});
  await usesUpThree();
});

it.runIf(REDIS_URL)("shares one count between servers through Redis", async () => {
  vi.stubEnv("REDIS_URL", REDIS_URL);
  await usesUpThree();
  const key = `test:${randomUUID()}`;
  expect(await allow(key, 1, 5_000)).toBe(true);
  close(); // a second server: a new connection, with nothing in its memory about this key
  vi.resetModules();
  const other = await import("@/lib/ratelimit");
  expect(await other.allow(key, 1, 5_000)).toBe(false);
});
