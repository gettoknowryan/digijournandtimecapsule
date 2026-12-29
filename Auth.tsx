import { useEffect, useState } from "react";
import { get, set, update } from "idb-keyval";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  BookOpen,
  HardDrive,
} from "lucide-react";
import { Scene } from "./Illustration";

export type Profile = { id: string; name: string; key?: CryptoKey };
type Packet = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };
type AccountRecord = { salt: Uint8Array<ArrayBuffer>; identity: Packet };
const encode = new TextEncoder();
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey(
    "raw",
    encode.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function pack(key: CryptoKey, value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    iv,
    data: await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encode.encode(JSON.stringify(value)),
    ),
  };
}
async function unpack(key: CryptoKey, packet: Packet) {
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: packet.iv },
        key,
        packet.data,
      ),
    ),
  );
}
export async function loadJournal(profile: Profile) {
  if (!profile.key) return get("journal");
  const packet = await get<Packet>("journal:" + profile.id);
  return packet ? unpack(profile.key, packet) : [];
}
export async function saveJournal(profile: Profile, data: unknown) {
  if (!profile.key) return set("journal", data);
  return set("journal:" + profile.id, await pack(profile.key, data));
}
export const demo = { id: "", name: "Mika" };
export function Brand() {
  return (
    <>
      <svg width="44" height="42" viewBox="0 0 50 44">
        <path fill="var(--green)" d="M1 7 26 18 38 8 28 36 17 25Z" />
        <path fill="var(--sage)" d="M6 25 25 25 28 36Z" />
        <path fill="var(--ink)" d="M28 36 39 10 49 6 42 14 38 14Z" />
        <path fill="var(--sand)" d="M1 7 25 25 17 25Z" />
        <path fill="var(--slate)" d="m26 18 12-10-13 17Z" />
      </svg>
      Tomoni{" "}
      <span className="sealmark" lang="ja">
        共に
      </span>
    </>
  );
}
export function Avatar({ guest, name }: { guest: boolean; name: string }) {
  return guest ? (
    <span className="avatarArt">
      <Scene index={4} />
    </span>
  ) : (
    <span className="monogram">{Array.from(name)[0]?.toUpperCase()}</span>
  );
}
function Password({
  confirm = false,
  signup = false,
}: {
  confirm?: boolean;
  signup?: boolean;
}) {
  const [visible, toggle] = useState(false);
  const field = confirm ? "confirm" : "password";
  return (
    <div>
      <label htmlFor={field}>{confirm ? "Confirm password" : "Password"}</label>
      <div className="field">
        <LockKeyhole />
        <input
          id={field}
          name={field}
          type={visible ? "text" : "password"}
          required
          minLength={signup ? 8 : undefined}
          placeholder={
            confirm
              ? "Repeat your password"
              : signup
                ? "At least 8 characters"
                : "Enter your password"
          }
          autoComplete={signup ? "new-password" : "current-password"}
        />
        <button
          type="button"
          aria-label={
            (visible ? "Hide " : "Show ") +
            (confirm ? "confirmation" : "password")
          }
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}
export function Auth({ enter }: { enter: (p: Profile) => void }) {
  const [signup, mode] = useState(location.hash === "#signup"),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const change = () => {
      mode(location.hash === "#signup");
      warn("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.title = (signup ? "Sign up" : "Log in") + " · Tomoni";
  }, [signup]);
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy) return;
    const fields = new FormData(ev.currentTarget),
      value = (name: string) => String(fields.get(name) || "");
    const address = value("email").trim().toLowerCase(),
      password = value("password"),
      name = value("name").trim();
    if (signup && !name) return warn("Enter a display name.");
    if (signup && password !== value("confirm"))
      return warn("Passwords don't match. Please try again.");
    wait(true);
    warn("");
    try {
      const index = "account:" + address;
      const account = await get<AccountRecord>(index);
      if (signup && account)
        return warn("This email already has a local account. Log in instead.");
      if (!signup && !account)
        return warn("No account found for this email in this browser.");
      const salt = account?.salt ?? crypto.getRandomValues(new Uint8Array(16));
      const key = await derive(password, salt);
      if (signup) {
        const identity = { id: crypto.randomUUID(), name };
        const record = { salt, identity: await pack(key, identity) };
        await update(index, (old) => {
          if (old) throw Error();
          return record;
        });
        enter({ ...identity, key });
      } else if (account) {
        const identity = await unpack(key, account.identity);
        enter({ ...identity, key });
      }
    } catch (e) {
      warn(
        e instanceof DOMException && e.name === "OperationError"
          ? "Incorrect password. Please try again."
          : "Unable to open local storage. Try a regular browser window.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="access">
      <section className="coverArt">
        <div className="authPainting">
          {signup ? (
            <Scene index={1} />
          ) : (
            <img src="assets/spring-diary.png" alt="" />
          )}
        </div>
        <div className="logo">
          <Brand />
        </div>
        <div className="motto">
          <h2>
            {signup ? (
              <>Your story starts here.</>
            ) : (
              <>A quiet place for your memories.</>
            )}
          </h2>
          <span lang="ja">
            {signup ? "新しい始まり" : "大切な思い出を、ここに。"}
          </span>
        </div>
      </section>
      <section className="credentials">
        <div className="authPanel">
          <div className="greeting">
            <span aria-hidden>✿</span>
            <span lang="ja">{signup ? "はじめまして" : "おかえりなさい"}</span>
          </div>
          <h1>{signup ? "Create account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Start your own Tomoni diary."
              : "Log in to continue your diary."}
          </p>
          <form onSubmit={submit} key={String(signup)}>
            {signup && (
              <div>
                <label htmlFor="name">Display name</label>
                <div className="field">
                  <UserRound />
                  <input
                    id="name"
                    name="name"
                    placeholder="What should we call you?"
                    autoComplete="nickname"
                    maxLength={24}
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="email">Email address</label>
              <div className="field">
                <Mail />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <Password signup={signup} />
            {signup && <Password confirm signup />}
            {error && <div role="alert">{error}</div>}
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
              <ArrowRight />
            </button>
          </form>
          <div className="swap">
            {signup ? "Already have an account?" : "New to Tomoni?"}{" "}
            <a href={signup ? "#login" : "#signup"}>
              {signup ? "Log in" : "Sign up"}
            </a>
          </div>
          {!signup && (
            <>
              <div className="or">or</div>
              <button
                className="demo"
                disabled={busy}
                onClick={() => enter(demo)}
              >
                <BookOpen />
                Explore demo
              </button>
            </>
          )}
          <div className="localNote">
            <HardDrive size={15} />
            {signup
              ? "Saved only in this browser. No password recovery."
              : "Local accounts stay in this browser."}
          </div>
        </div>
      </section>
    </div>
  );
}
