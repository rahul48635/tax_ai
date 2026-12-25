import { createClient } from "redis";

const FIRST_WAIT_MS = 1_500; // a new connection gets this long, so that Redis never holds a page up

function open(url: string) {
  const client = createClient({
    url,
    disableOfflineQueue: true, // while it's disconnected, fail at once instead of waiting
    commandOptions: { timeout: 1_000, rejectInFlight: true },
    socket: { connectTimeout: 5_000, reconnectStrategy: (tries) => Math.min(tries * 500, 15_000) },
  });
  let down = false;
  client.on("ready", () => (down = false));
  // It reconnects by itself. Say so once, not on every try.
  client.on("error", (error: Error) => {
    if (!down) console.error("Redis can't be reached, so limits are counted in this process:", error.message);
    down = true;
  });
  const connected = client.connect().catch(() => {});
  return { client, firstTry: Promise.race([connected, new Promise((done) => setTimeout(done, FIRST_WAIT_MS))]) };
}

// One connection for the whole app. It is kept on globalThis, because a reload in development runs this file again.
const shared = globalThis as { taxaiRedis?: ReturnType<typeof open> };

/** Redis, or null when REDIS_URL isn't set or it can't be reached. Everything has to work without it. */
export async function redis() {
  if (!process.env.REDIS_URL) return null;
  const { client, firstTry } = (shared.taxaiRedis ??= open(process.env.REDIS_URL));
  await firstTry;
  return client.isReady ? client : null;
}
