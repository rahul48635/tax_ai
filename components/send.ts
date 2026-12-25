/** Sends a request and returns an error message to show, or null when it worked. */
export async function send(url: string, method: string, body?: unknown): Promise<string | null> {
  try {
    const isForm = body instanceof FormData;
    const res = await fetch(url, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) return null;
    return (await res.json().catch(() => null))?.error ?? "That didn't work. Try again.";
  } catch {
    return "You seem to be offline. Check your connection and try again.";
  }
}
