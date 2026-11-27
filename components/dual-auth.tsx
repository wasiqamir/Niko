"use client";

import { useActionState, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import toast from "react-hot-toast";
import { login, signup } from "@/app/actions/auth";
import { useOpenWorkspace } from "@/components/workspace-cache";
import { ResendForm } from "@/components/resend-form";
import { firstError, type AuthState } from "@/lib/validators";

type Tab = "signin" | "create";
const FILL = "Please fill this to proceeds.";
const DRAFT_KEY = "niko-auth-draft";
const quiet =
  "outline-none focus:border-[#6d4dff]! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-[#6d4dff]! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!";

type Draft = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
};

function readDraft(): Draft {
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || "{}") as Draft;
  } catch {
    return {};
  }
}

export function DualAuth({
  tab = "signin",
  nextPath,
}: {
  tab?: Tab;
  nextPath?: string;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const dark = theme === "dark";

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/meetings");
  }, [router]);

  useEffect(() => {
    setTheme(window.localStorage.getItem("niko-theme") === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    setTheme((value) => {
      const next = value === "light" ? "dark" : "light";
      window.localStorage.setItem("niko-theme", next);
      return next;
    });
  };

  return (
    <FitScreen dark={dark}>
      <PersonalPanel dark={dark} initialTab={tab} nextPath={nextPath} onTheme={toggleTheme} theme={theme} />
    </FitScreen>
  );
}

function FitScreen({ dark, children }: { dark: boolean; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 1, width: 980 });

  useLayoutEffect(() => {
    const frameEl = frame.current;
    const boardEl = board.current;
    if (!frameEl || !boardEl) return;

    const fit = () => {
      const pad = 20;
      const width = Math.min(980, Math.max(280, frameEl.clientWidth - pad));
      boardEl.style.width = `${width}px`;
      const needed = boardEl.scrollHeight;
      const available = Math.max(frameEl.clientHeight - pad, 1);
      const scale = Math.min(1, available / Math.max(needed, 1));
      setBox((current) => (Math.abs(current.scale - scale) < 0.01 && current.width === width ? current : { scale, width }));
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frameEl);
    observer.observe(boardEl);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div ref={frame} className={`fixed inset-0 overflow-hidden font-[family-name:var(--font-jakarta)] ${dark ? "bg-[#16122b] text-[#f6f3ff]" : "bg-[#efeaff] text-[#1a1333]"}`}>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className={`absolute -left-24 top-10 h-72 w-72 rounded-full blur-3xl ${dark ? "bg-[#3a2a78]/50" : "bg-[#d9ccff]"}`} />
        <div className={`absolute top-0 right-[-4rem] h-80 w-80 rounded-full blur-3xl ${dark ? "bg-[#4c2ea8]/40" : "bg-[#c4b5fd]/80"}`} />
        <div className={`absolute bottom-[-6rem] left-1/3 h-64 w-64 rounded-full blur-3xl ${dark ? "bg-[#2a2158]/60" : "bg-white/80"}`} />
      </div>
      <div
        ref={board}
        style={{ width: box.width, transform: `translate(-50%, -50%) scale(${box.scale})` }}
        className="absolute top-1/2 left-1/2"
      >
        {children}
      </div>
    </div>
  );
}

function PersonalPanel({
  dark,
  initialTab,
  nextPath,
  onTheme,
  theme,
}: {
  dark: boolean;
  initialTab: Tab;
  nextPath?: string;
  onTheme: () => void;
  theme: "light" | "dark";
}) {
  const [tab, setTab] = useState<Tab>(initialTab);

  function chooseTab(next: Tab) {
    setTab(next);
    const path = next === "create" ? "/signup" : "/signin";
    document.title = next === "create" ? "Create account · Niko" : "Sign in · Niko";
    const nextUrl = `${path}${window.location.search}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }

  useEffect(() => {
    const path = initialTab === "create" ? "/signup" : "/signin";
    if (window.location.pathname !== path) {
      window.history.replaceState(window.history.state, "", `${path}${window.location.search}`);
    }
  }, [initialTab]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(false);
  const [gap, setGap] = useState("");
  const [ready, setReady] = useState(false);
  const [loginState, loginAction] = useActionState(login, {} as AuthState);
  const [signupState, signupAction] = useActionState(signup, {} as AuthState);
  useOpenWorkspace(loginState);

  useEffect(() => {
    const draft = readDraft();
    setName((current) => current || draft.name || "");
    setEmail((current) => current || draft.email || "");
    setPassword((current) => current || draft.password || "");
    setConfirm((current) => current || draft.confirm || "");
    setRemember((current) => current || window.localStorage.getItem("niko-remember") === "1");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, email, password, confirm }));
    window.localStorage.setItem("niko-remember", remember ? "1" : "0");
  }, [ready, name, email, password, confirm, remember]);

  useEffect(() => {
    if (loginState.error) toast.error(loginState.error);
  }, [loginState.error]);

  useEffect(() => {
    if (signupState.error) toast.error(signupState.error);
  }, [signupState.error]);

  function blockEmpty(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const fields = [...form.querySelectorAll<HTMLInputElement>("input[name]:not([type='hidden']):not([type='checkbox'])")];
    for (const field of fields) {
      const empty = !field.value.trim();
      const short = field.minLength > 0 && field.value.length > 0 && field.value.length < field.minLength;
      if (empty || short) {
        event.preventDefault();
        setGap(field.name);
        field.focus();
        toast.error(empty ? FILL : "Use at least 8 characters.");
        return;
      }
      if (field.name === "confirmPassword") {
        const password = form.elements.namedItem("password");
        if (password instanceof HTMLInputElement && password.value !== field.value) {
          event.preventDefault();
          setGap("confirmPassword");
          field.focus();
          toast.error("Passwords do not match.");
          return;
        }
      }
    }
    setGap("");
  }

  return (
    <section className={`w-full min-w-0 rounded-[28px] p-4 shadow-[0_20px_60px_rgb(90_70_180_/_0.12)] sm:p-6 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
      <PanelHead dark={dark} theme={theme} onTheme={onTheme} />
      <div className="mt-4 flex min-w-0 flex-col items-stretch gap-4 md:flex-row md:gap-5">
        <BrandSide />
        <div className={`min-w-0 rounded-[22px] border p-4 shadow-[0_12px_30px_rgb(109_77_255_/_0.06)] sm:p-5 md:flex-1 ${dark ? "border-[#3a3260] bg-[#1b1633]" : "border-[#f3effc] bg-white"}`}>
          <Tabs dark={dark} tab={tab} second="Create Account" onChange={chooseTab} />
          {tab === "signin" ? (
            <form action={loginAction} noValidate onSubmit={blockEmpty} className="mt-5">
              {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
              <h2 className="text-[1.35rem] font-extrabold">Welcome Back 👋</h2>
              <p className={`mt-1 text-[13px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>Sign in to continue to your account</p>
              <div className="mt-4 space-y-3">
                <IconField id="personal-email" name="email" type="email" label="Email address" autoComplete="email" icon={<MailIcon />} value={email} onValue={setEmail} error={gap === "email" ? FILL : firstError(loginState.fieldErrors?.email)} dark={dark} />
                <PasswordField id="personal-password" name="password" label="Password" autoComplete="current-password" value={password} onValue={setPassword} error={gap === "password" ? FILL : firstError(loginState.fieldErrors?.password)} dark={dark} />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" name="remember" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-3.5 w-3.5 rounded border-[#d9d3ea] accent-[#6d4dff]" />
                  Remember me
                </label>
                <Link href="/forgot-password" className="font-semibold text-[#6d4dff]">Forgot password?</Link>
              </div>
              {loginState.error ? <p className="mt-3 text-[13px] text-[#c24141]">{loginState.error}</p> : null}
              <div className="mt-4">
                <GradientButton pendingLabel="Signing in…">Sign In</GradientButton>
              </div>
              {loginState.unverified && loginState.email ? (
                <div className="mt-3">
                  <ResendForm email={loginState.email} />
                </div>
              ) : null}
              <p className={`mt-4 text-center text-[12.5px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>
                Don&apos;t have an account?{" "}
                <button type="button" onClick={() => chooseTab("create")} className="font-bold text-[#6d4dff]">Create one</button>
              </p>
            </form>
          ) : (
            <form action={signupAction} noValidate onSubmit={blockEmpty} className="mt-5">
              <h2 className="text-[1.35rem] font-extrabold">Create your account</h2>
              <p className={`mt-1 text-[13px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>It stays free. We email you a link to confirm it.</p>
              <div className="mt-4 space-y-3">
                <IconField id="personal-name" name="name" label="Your name" autoComplete="name" icon={<UserIcon />} value={name} onValue={setName} error={gap === "name" ? FILL : firstError(signupState.fieldErrors?.name)} dark={dark} />
                <IconField id="personal-new-email" name="email" type="email" label="Email address" autoComplete="email" icon={<MailIcon />} value={email} onValue={setEmail} error={gap === "email" ? FILL : firstError(signupState.fieldErrors?.email)} dark={dark} />
                <PasswordField id="personal-new-password" name="password" label="Password" autoComplete="new-password" value={password} onValue={setPassword} error={gap === "password" ? FILL : firstError(signupState.fieldErrors?.password)} dark={dark} />
                <PasswordField id="personal-confirm" name="confirmPassword" label="Confirm password" autoComplete="new-password" value={confirm} onValue={setConfirm} error={gap === "confirmPassword" ? FILL : firstError(signupState.fieldErrors?.confirmPassword)} dark={dark} />
              </div>
              {signupState.error ? <p className="mt-3 text-[13px] text-[#c24141]">{signupState.error}</p> : null}
              <div className="mt-4">
                <GradientButton pendingLabel="Creating account…">Create Account</GradientButton>
              </div>
              <p className={`mt-4 text-center text-[12.5px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>
                Already have an account?{" "}
                <button type="button" onClick={() => chooseTab("signin")} className="font-bold text-[#6d4dff]">Sign in</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function PanelHead({ dark, theme, onTheme }: { dark: boolean; theme: "light" | "dark"; onTheme: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <Link href="/" className="inline-flex items-center gap-2 text-[16px] font-extrabold">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#7c5cff] to-[#6d4dff] text-white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="5" width="16" height="15" rx="2" stroke="white" strokeWidth="1.8" />
            <path d="M4 10h16M8 3.5v4M16 3.5v4" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M8.5 14.5l2.2 2.2 4.3-4.4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        Niko
      </Link>
      <button type="button" onClick={onTheme} aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} className={`grid h-11 w-11 place-items-center rounded-full shadow-sm ${dark ? "bg-[#16122b] text-[#ffd56a]" : "bg-white text-[#6d4dff]"}`}>
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  );
}

function Tabs({ dark, tab, second, onChange }: { dark: boolean; tab: Tab; second: string; onChange: (tab: Tab) => void }) {
  return (
    <div className={`relative grid grid-cols-2 border-b text-center text-[13.5px] font-bold ${dark ? "border-[#3a3260]" : "border-[#efeaf8]"}`}>
      <span className="absolute bottom-0 h-0.5 w-1/2 bg-[#6d4dff] transition-transform duration-300" style={{ transform: tab === "create" ? "translateX(100%)" : "translateX(0)" }} />
      <button type="button" onClick={() => onChange("signin")} className={`pb-2 ${tab === "signin" ? "text-[#6d4dff]" : dark ? "text-[#b7b0d4]" : "text-[#8a84a6]"}`}>
        Sign In
      </button>
      <button type="button" onClick={() => onChange("create")} className={`pb-2 ${tab === "create" ? "text-[#6d4dff]" : dark ? "text-[#b7b0d4]" : "text-[#8a84a6]"}`}>
        {second}
      </button>
    </div>
  );
}

function IconField({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  icon,
  value,
  onValue,
  error,
  dark,
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  icon: ReactNode;
  value: string;
  onValue: (value: string) => void;
  error?: string;
  dark: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#b0aac6]">{icon}</span>
        <input
          id={id}
          name={name}
          type={type}
          required
          value={value}
          onChange={(event) => onValue(event.target.value)}
          placeholder={label}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          suppressHydrationWarning
          className={`h-11 w-full rounded-xl border pr-3 pl-10 text-[13.5px] ${quiet} ${dark ? "border-[#3a3260] bg-[#16122b] text-white placeholder:text-[#8d87ab]" : "border-[#ece7f6] bg-white placeholder:text-[#b0aac6]"}`}
        />
      </div>
      {error ? <p className="mt-1 text-[12px] text-[#c24141]">{error}</p> : null}
    </div>
  );
}

function PasswordField({
  id,
  name,
  label,
  autoComplete,
  value,
  onValue,
  error,
  dark,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onValue: (value: string) => void;
  error?: string;
  dark: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#b0aac6]"><LockIcon /></span>
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          required
          minLength={autoComplete === "new-password" ? 8 : undefined}
          value={value}
          onChange={(event) => onValue(event.target.value)}
          placeholder={label}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          suppressHydrationWarning
          className={`h-11 w-full rounded-xl border pr-10 pl-10 text-[13.5px] ${quiet} ${dark ? "border-[#3a3260] bg-[#16122b] text-white placeholder:text-[#8d87ab]" : "border-[#ece7f6] bg-white placeholder:text-[#b0aac6]"}`}
        />
        <button type="button" onClick={() => setShown((value) => !value)} aria-label={shown ? "Hide password" : "Show password"} className="absolute top-1/2 right-3 -translate-y-1/2 text-[#b0aac6]">
          <EyeIcon />
        </button>
      </div>
      {error ? <p className="mt-1 text-[12px] text-[#c24141]">{error}</p> : null}
    </div>
  );
}

function GradientButton({ children, pendingLabel }: { children: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#667bff] to-[#7a4dff] text-[14px] font-bold text-white shadow-[0_10px_22px_rgb(109_77_255_/_0.3)] disabled:opacity-60">
      {pending ? pendingLabel : children}
      {pending ? null : <span aria-hidden="true">→</span>}
    </button>
  );
}

function BrandSide() {
  const points = [
    { title: "One account", detail: "Sign in once. Host or join from the same place.", icon: <UserIcon /> },
    { title: "Forty quiet minutes", detail: "Every room stays a focused block of time.", icon: <CalIcon /> },
    { title: "HD, with the chat beside it", detail: "Video, files, and messages stay in the room.", icon: <CamIcon /> },
  ];
  const faces = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];

  return (
    <aside className="relative flex min-w-0 flex-col overflow-hidden rounded-[22px] bg-gradient-to-br from-[#3d2eb8] via-[#6d4dff] to-[#9a7bff] p-5 text-white md:w-[42%] md:max-w-[380px] md:shrink-0 md:p-6">
      <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-white/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-[#24146e]/50 blur-3xl" aria-hidden="true" />
      <p className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-[0.04em] ring-1 ring-white/20">
        <span className="h-1.5 w-1.5 rounded-full bg-[#d6ff6b]" />
        Niko
      </p>
      <h1 className="relative mt-4 font-[family-name:var(--font-fraunces)] text-[1.85rem] leading-[1.08] tracking-[-0.03em] sm:text-[2.05rem]">
        A calmer way to meet.
      </h1>
      <p className="relative mt-3 text-[13.5px] leading-6 text-white/80">
        Plan the hour, open the room, and keep the conversation in one place.
      </p>
      <ul className="relative mt-5 space-y-2.5">
        {points.map((point) => (
          <li key={point.title} className="flex items-start gap-3 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/15 text-white">{point.icon}</span>
            <span>
              <span className="block text-[13px] font-bold">{point.title}</span>
              <span className="mt-0.5 block text-[12px] leading-5 text-white/75">{point.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="relative mt-5 hidden items-center gap-3 rounded-2xl bg-[#1c1733]/35 px-3 py-3 ring-1 ring-white/15 sm:flex md:mt-auto">
        <div className="flex -space-x-2">
          {faces.map((src) => (
            <img key={src} src={src} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-[#6d4dff]" />
          ))}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-bold">Design Review</p>
          <p className="text-[11px] text-white/70">4 people · 15 min</p>
        </div>
      </div>
    </aside>
  );
}

function MailIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 7 9-7" /></svg>;
}
function LockIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
}
function EyeIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></svg>;
}
function UserIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="3" /><path d="M5 19a7 7 0 0 1 14 0" /></svg>;
}
function CamIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="7" width="12" height="10" rx="2" /><path d="M15 11l6-3v8l-6-3z" /></svg>;
}
function CalIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></svg>;
}
function MoonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.5 2.8a8.2 8.2 0 1 0 5.7 12.6A7.4 7.4 0 0 1 15.5 2.8z" fill="#6d4dff" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="#ffd56a" />
      <g stroke="#ffd56a" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
      </g>
    </svg>
  );
}
