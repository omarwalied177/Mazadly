import { API_BASE, authHeaders, parseJson } from "./client";

export type ThreadSummary = {
  id: string;
  with: { id: string; name: string } | null;
  about: { type: "listing" | "request"; title: string } | null;
  lastMessageAt: string;
  lastMessagePreview: string;
  unread: number;
};

export type ThreadMessage = {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
};

export type Thread = {
  id: string;
  with: { id: string; name: string } | null;
  about: { type: "listing" | "request"; id: string; title: string } | null;
  messages: ThreadMessage[];
};

export async function fetchThreads(token: string): Promise<{ threads: ThreadSummary[]; unreadTotal: number }> {
  const response = await fetch(`${API_BASE}/conversations`, { headers: authHeaders(token) });
  const payload = await parseJson<{ data: ThreadSummary[]; unreadTotal: number }>(response);
  return { threads: payload.data || [], unreadTotal: payload.unreadTotal || 0 };
}

export async function fetchThread(id: string, token: string): Promise<Thread> {
  const response = await fetch(`${API_BASE}/conversations/${id}/messages`, { headers: authHeaders(token) });
  const payload = await parseJson<{ data: Thread }>(response);
  return payload.data;
}

export async function startThread(
  target: { adId?: string; requestId?: string },
  token: string
): Promise<{ id: string }> {
  const response = await fetch(`${API_BASE}/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(target),
  });
  const payload = await parseJson<{ data: { _id: string } }>(response);
  return { id: payload.data._id };
}

export async function postMessage(threadId: string, body: string, token: string): Promise<ThreadMessage> {
  const response = await fetch(`${API_BASE}/conversations/${threadId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ body }),
  });
  const payload = await parseJson<{ data: ThreadMessage }>(response);
  return payload.data;
}

export async function fetchUnreadMessages(token: string): Promise<number> {
  const response = await fetch(`${API_BASE}/conversations/unread-count`, { headers: authHeaders(token) });
  const payload = await parseJson<{ unread: number }>(response);
  return payload.unread || 0;
}
