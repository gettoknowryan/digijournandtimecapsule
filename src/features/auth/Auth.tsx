import { useEffect, useState } from "react";
import { authenticate, demo, type Profile } from "@/services/auth";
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
import { Scene } from "@/components/common/Illustration";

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
      const result = await authenticate(address, password, name, signup);
      if (typeof result === "string") return warn(result);
      enter(result);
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
