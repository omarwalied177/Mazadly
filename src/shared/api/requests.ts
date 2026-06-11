export type ApiRequest = {
  _id: string;
  title: string;
  category: string;
  specs: string;
  minBudget: number;
  maxBudget: number;
  currency: string;
  urgency: string;
  offersCount: number;
  status: string;
  createdAt: string;
};

type ApiListResponse<T> = {
  success: boolean;
  count: number;
  data: T[];
  message?: string;
};

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }
  return payload;
}

export async function fetchRequests() {
  const response = await fetch("/api/requests");
  const payload = await parseJson<ApiListResponse<ApiRequest>>(response);
  return payload.data;
}

export async function fetchMyRequests(userId: string): Promise<ApiRequest[]> {
  const response = await fetch(`/api/requests?userId=${encodeURIComponent(userId)}&limit=50`);
  const payload = await parseJson<ApiListResponse<ApiRequest>>(response);
  return payload.data;
}


export async function createRequest(payload: Record<string, unknown>, token: string) {
  const response = await fetch("/api/requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson(response);
}

export async function fetchRequestById(id: string) {
  const response = await fetch(`/api/requests/${id}`);
  const payload = await parseJson<{ success: boolean; data: ApiRequest }>(response);
  return payload.data;
}

export async function submitOffer(requestId: string, price: number, note: string, token: string) {
  const response = await fetch(`/api/requests/${requestId}/offers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ price, note }),
  });
  return parseJson(response);
}

const avatarColors = ["#6366F1", "#EC4899", "#10B981", "#F59E0B", "#3B82F6", "#8B5CF6"];

function formatRelativeTime(dateString: string) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export type RequestCard = {
  id: string;
  user: string;
  avatar: string;
  avatarColor: string;
  item: string;
  category: string;
  budget: string;
  postedAgo: string;
  offersCount: number;
  description: string;
  tags: string[];
  urgent: boolean;
};

export function mapRequestToCard(
  request: ApiRequest,
  index: number
): RequestCard {
  const initials = (request.title || "")
    .split(" ")
    .slice(0, 2)
    .map((word) => word?.[0]?.toUpperCase() || "")
    .join("");

  const minBudget = Number(request.minBudget ?? 0);
  const maxBudget = Number(request.maxBudget ?? 0);

  return {
    id: request._id ?? "",
    user: "Buyer",
    avatar: initials || "BY",
    avatarColor: avatarColors[index % avatarColors.length],
    item: request.title ?? "",
    category: request.category ?? "General",
    budget: `$${minBudget.toLocaleString()} – $${maxBudget.toLocaleString()}`,
    postedAgo: request.createdAt
      ? formatRelativeTime(request.createdAt)
      : "Recently",
    offersCount: Number(request.offersCount ?? 0),
    description: request.specs ?? "",
    tags: (request.category ?? "")
      .split(/[\s&]+/)
      .filter(Boolean)
      .slice(0, 3),
    urgent:
      request.urgency === "today" ||
      request.urgency === "days",
  };
}