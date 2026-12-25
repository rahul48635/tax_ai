import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { requireEnv } from "./env";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  length: number,
) => Promise<Buffer>;

function key(): Buffer {
  const hex = requireEnv("ENCRYPTION_KEY");
  if (!/^[0-9a-f]{64}$/i.test(hex))
    throw new Error("ENCRYPTION_KEY must be 64 hex characters");
  return Buffer.from(hex, "hex");
}

/**
 * AES-256-GCM. `context` names the owner and field (for example "user1:pan"), so a
 * value copied into another row or column will not decrypt.
 */
export function encrypt(plain: string, context: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function decrypt(value: string, context: string): string {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12), {
    authTagLength: 16,
  });
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(raw.subarray(12, 28));
  return decipher.update(raw.subarray(28), undefined, "utf8") + decipher.final("utf8");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

const DUMMY_HASH = `${"00".repeat(16)}:${"00".repeat(64)}`;

/** Does the same work when the account has no password, so timing reveals nothing. */
export async function checkPassword(password: string, stored: string | null) {
  const [salt, hash] = (stored ?? DUMMY_HASH).split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = await scrypt(password, Buffer.from(salt, "hex"), 64);
  return timingSafeEqual(actual, expected) && stored !== null;
}

/** Changes with the password. Sign-ins and emailed links carry it, so a new password ends the old ones. */
export const signInStamp = (user: { id: string; passwordHash: string | null }) => fingerprint([user.id, user.passwordHash]);

export const fingerprint = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
