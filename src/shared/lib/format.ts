// Display helpers shared by the listing, marketplace and detail pages.

export function formatMoney(value?: number | null) {
  const amount = Number(value ?? 0);
  return `$${amount.toLocaleString("en-US")}`;
}

export type TimeLeft = {
  ended: boolean;
  /** Short label for cards: "2d 4h", "4h 12m", "12m 08s", "Ended". */
  label: string;
  /** Full label for the detail page: "2d 4h 12m" or "4h 12m 08s". */
  long: string;
  urgent: boolean;
  endsToday: boolean;
};

const MINUTE = 60_000;

export function getTimeLeft(endDate?: string | null, now: number = Date.now()): TimeLeft {
  if (!endDate) {
    return { ended: true, label: "No end date", long: "No end date", urgent: false, endsToday: false };
  }

  const diff = new Date(endDate).getTime() - now;
  if (!Number.isFinite(diff) || diff <= 0) {
    return { ended: true, label: "Ended", long: "Auction ended", urgent: false, endsToday: false };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  const urgent = totalSeconds < 60 * 60;

  let label: string;
  if (days > 0) label = `${days}d ${hours}h`;
  else if (hours > 0) label = `${hours}h ${pad(minutes)}m`;
  else label = `${minutes}m ${pad(seconds)}s`;

  let long: string;
  if (days > 0) long = `${days}d ${hours}h ${minutes}m`;
  else if (hours > 0) long = `${hours}h ${minutes}m ${pad(seconds)}s`;
  else long = `${minutes}m ${pad(seconds)}s`;

  return {
    ended: false,
    label,
    long,
    urgent,
    endsToday: diff < 24 * 60 * MINUTE,
  };
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value?: string | null) {
  if (!value) return "recently";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "recently";

  const minutes = Math.floor((Date.now() - then) / MINUTE);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

export function initials(name?: string | null) {
  const words = (name || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "MZ";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
