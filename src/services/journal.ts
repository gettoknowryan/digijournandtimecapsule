import { get, set } from "idb-keyval";
import type { Profile } from "@/services/auth";
import type { Entry } from "@/types/Entry";
import { pack, unpack, type Packet } from "@/services/storage";
export async function loadJournal(
  profile: Profile,
): Promise<Entry[] | undefined> {
  if (!profile.key) return get("journal");
  const packet = await get<Packet>("journal:" + profile.id);
  return packet ? unpack(profile.key, packet) : [];
}
export async function saveJournal(profile: Profile, data: Entry[]) {
  if (!profile.key) return set("journal", data);
  return set("journal:" + profile.id, await pack(profile.key, data));
}
