import type { ActiveBid, AppNotification } from "../context/AppContext";

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export async function fetchMyBids(userId: string): Promise<ActiveBid[]> {
  // Use userId param — backend supports both userId and legacy bidderName
  const res = await fetch(`/api/bids/mine?userId=${encodeURIComponent(userId)}`);
  const payload = await parseJson<{ success: boolean; data: ActiveBid[] }>(res);
  return payload.data;
}

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const res = await fetch(`/api/notifications?userId=${encodeURIComponent(userId)}`);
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
  userId: string,
  notif: { text: string; type: "warning" | "info" | "success"; adId?: string }
): Promise<void> {
  await fetch("/api/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, ...notif }),
  });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await fetch(`/api/notifications/read-all?userId=${encodeURIComponent(userId)}`, {
    method: "PATCH",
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
