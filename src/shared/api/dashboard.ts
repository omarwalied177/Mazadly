import type { ActiveBid, AppNotification } from "../context/AppContext";
import { API_BASE, authHeaders, parseJson } from "./client";

export async function fetchMyBids(token: string): Promise<ActiveBid[]> {
  const res = await fetch(`${API_BASE}/bids/mine`, {
    headers: authHeaders(token),
  });
  const payload = await parseJson<{ success: boolean; data: ActiveBid[] }>(res);
  return payload.data;
}

export async function fetchNotifications(token: string): Promise<AppNotification[]> {
  const res = await fetch(`${API_BASE}/notifications`, {
    headers: authHeaders(token),
  });
  const payload = await parseJson<{ success: boolean; data: any[] }>(res);
  return payload.data.map((n) => ({
    id: n._id,
    text: n.text,
    type: n.type,
    time: formatRelTime(n.createdAt),
    read: n.read,
  }));
}

export async function saveNotification(
  token: string,
  notif: { text: string; type: "warning" | "info" | "success"; adId?: string }
): Promise<void> {
  await fetch(`${API_BASE}/notifications`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(notif),
  });
}

export async function markAllNotificationsRead(token: string): Promise<void> {
  await fetch(`${API_BASE}/notifications/read-all`, {
    method: "PATCH",
    headers: authHeaders(token),
  });
}

function formatRelTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
