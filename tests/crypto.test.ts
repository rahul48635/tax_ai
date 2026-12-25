import { beforeAll, expect, it } from "vitest";
import { checkPassword, decrypt, encrypt, hashPassword } from "@/lib/crypto";

beforeAll(() => { process.env.ENCRYPTION_KEY = "ab".repeat(32); });

it("round-trips, and won't decrypt for another user or field", () => {
  const value = encrypt("ABCPE1234F", "user1:pan");
  expect(value).not.toContain("ABCPE");
  expect(decrypt(value, "user1:pan")).toBe("ABCPE1234F");
  expect(() => decrypt(value, "user2:pan")).toThrow();
});
it("detects tampering", () => {
  const raw = Buffer.from(encrypt("secret", "a"), "base64");
  raw[raw.length - 1] ^= 1;
  expect(() => decrypt(raw.toString("base64"), "a")).toThrow();
});
it("accepts only the right password", async () => {
  const hash = await hashPassword("correct horse battery");
  expect(await checkPassword("correct horse battery", hash)).toBe(true);
  expect(await checkPassword("wrong", hash)).toBe(false);
  expect(await checkPassword("", null)).toBe(false);
});
