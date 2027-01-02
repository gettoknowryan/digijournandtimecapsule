import { get, update } from "idb-keyval";
import { derive, pack, unpack, type Packet } from "@/services/storage";
export type Profile = { id: string; name: string; key?: CryptoKey };
type AccountRecord = { salt: Uint8Array<ArrayBuffer>; identity: Packet };
export const demo = { id: "", name: "Mika" };

export async function authenticate(
  address: string,
  password: string,
  name: string,
  signup: boolean,
): Promise<Profile | string> {
  const index = "account:" + address;
  const account = await get<AccountRecord>(index);
  if (signup && account)
    return "This email already has a local account. Log in instead.";
  if (!signup && !account)
    return "No account found for this email in this browser.";
  const salt = account?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(password, salt);
  if (signup) {
    const identity = { id: crypto.randomUUID(), name };
    const record = { salt, identity: await pack(key, identity) };
    await update(index, (old) => {
      if (old) throw Error();
      return record;
    });
    return { ...identity, key };
  }
  if (account) {
    const identity = await unpack(key, account.identity);
    return { ...identity, key };
  }
  throw new Error("Missing account");
}
