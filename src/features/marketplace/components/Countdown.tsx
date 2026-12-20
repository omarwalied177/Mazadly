import { useEffect, useState } from "react";
import { getTimeLeft } from "../../../shared/lib/format";

/** Ticking countdown. Recomputes from the end date every second so it stays
 *  correct after a background tab or a laptop wake. */
export function Countdown({
  endDate,
  format = "short",
}: {
  endDate?: string | null;
  format?: "short" | "long";
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeLeft = getTimeLeft(endDate, now);

  if (timeLeft.ended) {
    return (
      <span className="mz-state mz-state--ended">
        <span className="mz-dot" />
        Ended
      </span>
    );
  }

  const text = format === "long" ? timeLeft.long : timeLeft.label;

  return (
    <span className={`mz-state ${timeLeft.urgent ? "mz-state--live" : ""} mz-num`}>
      <span className="mz-dot" />
      {timeLeft.urgent ? `${text} left` : `Ends in ${text}`}
    </span>
  );
}
