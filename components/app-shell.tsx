"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { clearWorkspace } from "@/components/workspace-cache";
import { MeetingJoin } from "@/components/meeting-join";
import type { DashMeeting } from "@/lib/dashboard-types";

const NAV = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "home" },
  { id: "create", label: "Create Meeting", href: "/meetings", icon: "plus" },
  { id: "meetings", label: "My Meetings", href: "/dashboard/meetings", icon: "calendar" },
  { id: "settings", label: "Settings", href: "/dashboard/settings", icon: "gear" },
  { id: "help", label: "Help & Support", href: "/dashboard/help", icon: "help" },
] as const;

export type ShellPage = (typeof NAV)[number]["id"];

const DashTheme = createContext(false);

export function useDashDark() {
  return useContext(DashTheme);
}

export function AppShell({
  name,
  email,
  meetings = [],
  children,
}: {
  name: string;
  email: string;
  meetings?: DashMeeting[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const current: ShellPage = pathname.startsWith("/dashboard/meetings")
    ? "meetings"
    : pathname.startsWith("/dashboard/settings")
      ? "settings"
      : pathname.startsWith("/dashboard/help")
        ? "help"
        : pathname === "/meetings"
          ? "create"
          : "dashboard";
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const found = needle ? meetings.filter((meeting) => meeting.title.toLowerCase().includes(needle)) : [];

  useEffect(() => {
    setDark(window.localStorage.getItem("niko-theme") === "dark");
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    function close(event: PointerEvent) {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [accountOpen]);

  function chooseTheme(next: boolean) {
    setDark(next);
    window.localStorage.setItem("niko-theme", next ? "dark" : "light");
  }

  return (
    <DashTheme.Provider value={dark}>
    <div className={`min-h-screen font-[family-name:var(--font-jakarta)] ${dark ? "bg-[#100d1c] text-[#f6f3ff]" : "bg-[#f6f4fc] text-[#1c1733]"}`}>
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className={`${menu ? "fixed inset-0 z-40 flex" : "hidden"} lg:sticky lg:top-0 lg:flex lg:h-dvh lg:max-h-dvh lg:overflow-hidden lg:flex-col ${dark ? "bg-[#1b1630]" : "bg-white"} border-r ${dark ? "border-[#2c2548]" : "border-[#efeaf8]"}`}>
          <button type="button" className="absolute top-4 right-4 z-10 text-sm font-bold lg:hidden" onClick={() => setMenu(false)}>
            Close
          </button>
          <div className="flex h-full max-h-full w-[248px] flex-col px-4 py-4">
            <Link href="/dashboard" prefetch className="inline-flex min-w-0 items-center gap-2.5 px-2 text-[18px] font-extrabold">
              <LogoMark />
              Niko
            </Link>
            <nav className="mt-5 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Dashboard">
              {NAV.map((item) => {
                const active = item.id === current;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    prefetch
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenu(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold ${
                      active
                        ? "bg-[#efe8ff] text-[#6d4dff]"
                        : dark
                          ? "text-[#c9c2e2] hover:bg-[#2a2444]"
                          : "text-[#6f6a86] hover:bg-[#f7f4ff]"
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-4 shrink-0 rounded-[24px] bg-gradient-to-b from-[#f7f2ff] via-[#efe6ff] to-[#e4d9ff] p-4 text-[#1c1733] shadow-[0_12px_28px_rgba(109,77,255,0.16)]">
              <div className="flex items-start gap-3">
                <Rocket />
                <div className="min-w-0 pt-0.5">
                  <p className="text-[16px] font-extrabold leading-tight">Upgrade to Pro</p>
                  <p className="mt-1 text-[12.5px] leading-5 text-[#6a6288]">Recordings and more room for the meetings you host.</p>
                </div>
              </div>
              <button type="button" className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-full bg-[#6d4dff] px-3 text-[13.5px] font-bold text-white">
                Go Pro →
              </button>
            </div>
          </div>
          {menu ? <button type="button" aria-label="Close menu" className="min-h-full flex-1 bg-[#1c1733]/30 lg:hidden" onClick={() => setMenu(false)} /> : null}
        </aside>

        <div className="min-w-0">
          <header className="flex items-center gap-3 px-4 py-4 sm:px-6">
            <button type="button" className={`grid h-10 w-10 place-items-center rounded-xl shadow-sm lg:hidden ${dark ? "bg-[#221c3c]" : "bg-white"}`} aria-label="Open menu" onClick={() => setMenu(true)}>
              <NavIcon name="home" />
            </button>
            <div className="relative min-w-0 flex-1">
              <label className={`flex h-11 items-center gap-2 rounded-full px-4 shadow-sm ${dark ? "bg-[#221c3c]" : "bg-[#f3eeff]"}`}>
                <SearchIcon />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search meetings"
                  className="min-w-0 flex-1 border-0 bg-transparent text-[13.5px] shadow-none! ring-0 outline-none placeholder:text-[#b0aac4] focus:border-transparent! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-transparent! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!"
                />
              </label>
              {needle ? (
                <div className={`absolute top-12 right-0 left-0 z-30 max-h-72 overflow-y-auto rounded-2xl p-2 shadow-xl ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                  {found.length === 0 ? <p className={`px-3 py-4 text-[13px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a8]"}`}>No meeting with that name.</p> : null}
                  <ul>
                    {found.map((meeting) => (
                      <li key={meeting.code}>
                        <MeetingJoin code={meeting.code} startAt={meeting.startAt} action={meeting.action} className={`block rounded-xl px-3 py-2 ${dark ? "hover:bg-[#2a2444]" : "hover:bg-[#f7f4ff]"}`}>
                          <span className="block truncate text-[13.5px] font-bold">{meeting.title}</span>
                          <span className={`mt-0.5 block text-[12px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a8]"}`}>{meeting.time}</span>
                        </MeetingJoin>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              onClick={() => chooseTheme(!dark)}
              className={`grid h-11 w-11 place-items-center rounded-full shadow-sm ${dark ? "bg-[#221c3c] text-[#ffd56a]" : "bg-white text-[#6d4dff]"}`}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <div className="relative" ref={accountRef}>
              <button type="button" onClick={() => setAccountOpen((open) => !open)} className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1">
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-[#d9d3ea] text-[12px] font-extrabold text-[#4c4570]">
                  {initials(name)}
                </span>
                <span className="hidden text-[13.5px] font-bold sm:inline">{name}</span>
                <Caret />
              </button>
              {accountOpen ? (
                <div className={`absolute top-12 right-0 z-20 w-56 rounded-2xl p-3 shadow-xl ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                  <p className="text-[13px] font-bold">{name}</p>
                  <p className={`mt-1 truncate text-[12px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a8]"}`}>{email}</p>
                  <form action={logout} className="mt-3" onSubmit={() => { window.sessionStorage.removeItem("niko-stay"); clearWorkspace(); }}>
                    <button type="submit" className="text-[13px] font-bold text-[#6d4dff]">Log out</button>
                  </form>
                </div>
              ) : null}
            </div>
          </header>
          {children}
        </div>
      </div>
    </div>
    </DashTheme.Provider>
  );
}

function LogoMark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#7c5cff] to-[#6d4dff] text-white">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2" stroke="white" strokeWidth="1.8" />
        <path d="M4 10h16M8 3.5v4M16 3.5v4" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function Rocket() {
  return (
    <svg width="46" height="46" viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="#efe8ff" />
      <path d="M32 12c8 6 10 16 10 22-6 2-14 2-20 0 0-6 2-16 10-22z" fill="#7c5cff" />
      <circle cx="32" cy="26" r="3" fill="#fff" />
      <path d="M22 34l-6 8 8-2M42 34l6 8-8-2" fill="#b9a6ff" />
    </svg>
  );
}

function NavIcon({ name }: { name: string }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true as const };
  if (name === "home") return <svg {...common}><path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" /></svg>;
  if (name === "calendar" || name === "cal") return <svg {...common}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3.5v4M16 3.5v4" /></svg>;
  if (name === "plus") return <svg {...common}><path d="M12 5v14M5 12h14" strokeLinecap="round" /></svg>;
  if (name === "gear") return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 16v.5M12 8a2.5 2.5 0 0 1 1.5 4c-.8.5-1.5.8-1.5 1.8" /></svg>;
}

function SearchIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b0aac4" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>;
}
function Caret() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}
function Sun() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="#ffd56a" />
      <g stroke="#ffd56a" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
      </g>
    </svg>
  );
}
function Moon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.5 2.8a8.2 8.2 0 1 0 5.7 12.6A7.4 7.4 0 0 1 15.5 2.8z" fill="#6d4dff" />
    </svg>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "N";
}
