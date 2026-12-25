import { fingerprint } from "./crypto";
import { redis } from "./redis";

/**
 * True while `key` has been used at most `limit` times in the last window. With Redis, every server
 * shares one count. Without it, each server process keeps its own.
 */
export async function allow(key: string, limit: number, windowMs: number) {
  // Hashed, because some keys hold an email address.
  const used = (await countInRedis(`taxai:limit:${fingerprint(key)}`, windowMs)) ?? countHere(key, windowMs);
  return used <= limit;
}

async function countInRedis(name: string, windowMs: number) {
  try {
    const store = await redis();
    if (!store) return null;
    // The first use starts the window, and Redis forgets the count when the window ends.
    const [, used] = await store.multi().set(name, 0, { condition: "NX", expiration: { type: "PX", value: windowMs } }).incr(name).exec();
    return Number(used);
  } catch {
    return null; // the connection was lost on the way
  }
}

const hits = new Map<string, { count: number; resetAt: number }>();

function countHere(key: string, windowMs: number, now = Date.now()) {
  if (hits.size > 5000)
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  return ++entry.count;
}
