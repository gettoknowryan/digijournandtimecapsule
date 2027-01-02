import { useState, useEffect } from "react";

export function Countdown({ date }: { date: number }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const s = Math.ceil((date - now) / 1000);
  return (
    <p>
      {s > 0
        ? Math.floor(s / 86400) +
          "d " +
          (Math.floor(s / 3600) % 24) +
          "h " +
          (Math.floor(s / 60) % 60) +
          "m " +
          (s % 60) +
          "s remaining"
        : "Ready to open"}
    </p>
  );
}
