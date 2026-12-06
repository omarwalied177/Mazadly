// One place for the API base URL and the auth header.
// In dev, vite proxies /api to the backend (see vite.config.ts).
// In production, set VITE_API_URL to the deployed backend, e.g. https://mazadly-api.onrender.com/api
export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "/api";

export function authHeaders(token?: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((payload as { message?: string }).message || "Request failed");
  }
  return payload as T;
}
