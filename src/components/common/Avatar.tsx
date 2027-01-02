import { Scene } from "./Illustration";

export function Avatar({ guest, name }: { guest: boolean; name: string }) {
  return guest ? (
    <span className="avatarArt">
      <Scene index={4} />
    </span>
  ) : (
    <span className="monogram">{Array.from(name)[0]?.toUpperCase()}</span>
  );
}
