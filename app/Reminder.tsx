import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { day } from "./model";

export default function Reminder({
  identity,
  settings,
  write,
}: {
  identity: string;
  settings: boolean;
  write: () => void;
}) {
  const key = "tomoni.reminder." + identity;
  const [time, setTime] = useState("");
  const [due, show] = useState(false);
  useEffect(() => {
    function check() {
      const now = new Date();
      const at = localStorage.getItem(key) || "";
      setTime(at);
      const today = day(+now);
      const ready =
        !!at &&
        now.toTimeString().slice(0, 5) >= at &&
        localStorage.getItem(key + ".done") !== today;
      show(ready);
      if (
        ready &&
        document.hidden &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted" &&
        localStorage.getItem(key + ".desktop") === "yes" &&
        localStorage.getItem(key + ".sent") !== today
      ) {
        try {
          new Notification("Tomoni", {
            body: "Take a moment to write about today.",
            tag: "tomoni-daily",
          });
          localStorage.setItem(key + ".sent", today);
        } catch {
          /* Mobile browsers may support in-app notices only. */
        }
      }
    }
    check();
    const timer = setInterval(check, 20000);
    window.addEventListener("tomoniReminder", check);
    window.addEventListener("storage", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("tomoniReminder", check);
      window.removeEventListener("storage", check);
    };
  }, [key]);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    setDesktop(
      localStorage.getItem(key + ".desktop") === "yes" &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted",
    );
  }, [key]);
  function change(value: string) {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    localStorage.removeItem(key + ".done");
    window.dispatchEvent(new Event("tomoniReminder"));
  }
  function dismiss() {
    localStorage.setItem(key + ".done", day(Date.now()));
    window.dispatchEvent(new Event("tomoniReminder"));
  }
  if (settings)
    return (
      <section className="grid gap-2">
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            checked={!!time}
            onChange={(v) => change(v.target.checked ? "20:00" : "")}
          />
          Daily writing reminder
        </label>
        {time && (
          <>
            <label>
              Local time
              <input
                type="time"
                value={time}
                onChange={(v) => change(v.target.value)}
              />
            </label>
            {typeof Notification !== "undefined" && (
              <label className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={desktop}
                  onChange={async (v) => {
                    const on =
                      v.target.checked &&
                      (await Notification.requestPermission()) === "granted";
                    localStorage.setItem(key + ".desktop", on ? "yes" : "no");
                    setDesktop(on);
                  }}
                />
                Notify me while this tab is in the background
              </label>
            )}
            <small>
              Applies to this browser while Tomoni is open. You’ll also see the
              reminder when you return later today.
            </small>
          </>
        )}
      </section>
    );
  if (!due) return null;
  return (
    <aside className="flex items-center gap-3 flex-wrap rounded-xl bg-orange-100 p-4 mb-5">
      <Bell />
      Time to write about today.
      <button
        onClick={() => {
          dismiss();
          write();
        }}
      >
        New entry
      </button>
      <button
        className="ml-auto"
        aria-label="Dismiss reminder"
        onClick={dismiss}
      >
        <X />
      </button>
    </aside>
  );
}
