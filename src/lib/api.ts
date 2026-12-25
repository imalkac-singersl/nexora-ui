import { API_BASE_URL } from "./config";
import type { Message, Role } from "./types";

/**
 * POST {API_BASE_URL}/chat with `{ message, model_id }`, returns the harness's `reply`.
 * `model_id` is the Bedrock model the harness should pass to the Converse API.
 */
export async function sendMessage(
  message: string,
  modelId: string,
  signal?: AbortSignal,
): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, model_id: modelId }),
      signal,
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new Error(`Can't reach the Nexora API at ${API_BASE_URL}. Is the harness running?`);
  }

  if (!res.ok) throw new Error(`Request failed (${res.status} ${res.statusText})`);
  const data = (await res.json()) as { reply?: unknown };
  return typeof data.reply === "string" ? data.reply : "";
}

export const isAbortError = (err: unknown) =>
  err instanceof DOMException && err.name === "AbortError";

/** GET {API_BASE_URL}/chat/history: the conversation so far, oldest first. */
export async function fetchHistory(signal?: AbortSignal): Promise<Message[]> {
  const res = await fetch(`${API_BASE_URL}/chat/history`, { signal });
  if (!res.ok) throw new Error(`Request failed (${res.status} ${res.statusText})`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) return [];
  return data
    .filter(
      (m): m is { role: Role; content: string } =>
        (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string",
    )
    .map((m) => ({ id: crypto.randomUUID(), role: m.role, content: m.content }));
}

/** DELETE {API_BASE_URL}/chat/history: clears the saved conversation on the harness. */
export async function clearHistory(): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/chat/history`, { method: "DELETE" });
  } catch {
    throw new Error(`Can't reach the Nexora API at ${API_BASE_URL}. Is the harness running?`);
  }
  if (!res.ok) throw new Error(`Couldn't clear the chat (${res.status} ${res.statusText})`);
}
