/**
 * Base URL of the Nexora harness API, including the `/api` prefix.
 * Set NEXT_PUBLIC_NEXORA_API_URL in `.env.local` (read at build time, called from the browser).
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_NEXORA_API_URL?.trim() || "http://localhost:8000/api"
).replace(/\/+$/, "");
