import { fmt, today } from "../utils/journal";

export function DiaryIntro({ name }: { name: string }) {
  return (
    <>
      <small>
        {fmt(+today, {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}
      </small>
      <h1>
        Good{" "}
        {today.getHours() < 12
          ? "morning"
          : today.getHours() < 18
            ? "afternoon"
            : "evening"}
        , {name}.
      </h1>
      <div>What would you like to remember today?</div>
    </>
  );
}
