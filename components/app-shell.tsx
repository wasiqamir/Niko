"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";

const NAV = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "home" },
  { id: "create", label: "Create Meeting", href: "/meetings", icon: "plus" },
  { id: "meetings", label: "My Meetings", href: "/dashboard#meetings", icon: "calendar" },
  { id: "teams", label: "Team Workspace", href: "/coming-soon", icon: "users" },
  { id: "calendar", label: "Calendar", href: "/dashboard#calendar", icon: "cal" },
  { id: "files", label: "Files", href: "/coming-soon", icon: "folder" },
  { id: "settings", label: "Settings", href: "/dashboard#settings", icon: "gear" },
  { id: "help", label: "Help & Support", href: "/dashboard#help", icon: "help" },
] as const;

export function AppShell({
  name,
  email,
  current,
  query,
  onQuery,
  children,
}: {
  name: string;
  email: string;
  current: "dashboard" | "create";
  query?: string;
  onQuery?: (value: string) => void;
  children: (dark: boolean) => ReactNode;
}) {
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState("");
  const search = query ?? localQuery;
  const setSearch = onQuery ?? setLocalQuery;

  return (
    <div className={`min-h-screen font-[family-name:var(--font-jakarta)] ${dark ? "bg-[#141027] text-[#f4f0ff]" : "bg-[#f6f4fc] text-[#1c1733]"}`}>
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className={`${menu ? "fixed inset-0 z-40 flex" : "hidden"} lg:sticky lg:top-0 lg:flex lg:h-dvh lg:max-h-dvh lg:overflow-hidden lg:flex-col ${dark ? "bg-[#1b1630]" : "bg-white"} border-r ${dark ? "border-[#2c2548]" : "border-[#efeaf8]"}`}>
          <button type="button" className="absolute top-4 right-4 z-10 text-sm font-bold lg:hidden" onClick={() => setMenu(false)}>
            Close
          </button>
          <div className="flex h-full max-h-full w-[248px] flex-col px-4 py-4">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <Link href="/" className="inline-flex min-w-0 items-center gap-2.5 px-2 text-[18px] font-extrabold">
                <LogoMark />
                Niko
              </Link>
              <div className={`flex shrink-0 items-center gap-1 rounded-full p-1 ${dark ? "bg-[#2a2444]" : "bg-[#f4f1fb]"}`}>
                <button type="button" aria-label="Light theme" onClick={() => setDark(false)} className={`grid h-8 w-8 place-items-center rounded-full ${dark ? "" : "bg-white shadow-sm"}`}>
                  <Sun />
                </button>
                <button type="button" aria-label="Dark theme" onClick={() => setDark(true)} className={`grid h-8 w-8 place-items-center rounded-full ${dark ? "bg-[#3a3260]" : ""}`}>
                  <Moon />
                </button>
              </div>
            </div>
            <nav className="mt-4 flex flex-col gap-0.5" aria-label="Dashboard">
              {NAV.map((item) => {
                const active = item.id === current;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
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
            <div className="mt-4 shrink-0 rounded-[20px] bg-gradient-to-b from-[#f4efff] to-[#ebe3ff] p-3 pt-2.5 text-[#1c1733]">
              <div className="flex items-center gap-2.5">
                <Rocket />
                <div className="min-w-0">
                  <p className="text-[14px] font-extrabold leading-tight">Upgrade to Pro</p>
                  <p className="mt-0.5 text-[11.5px] leading-4 text-[#6f6890]">Unlock more features for your meetings.</p>
                </div>
              </div>
              <button type="button" className="mt-2.5 inline-flex h-8 w-full items-center justify-center rounded-full bg-[#6d4dff] px-3 text-[12.5px] font-bold text-white">
                Go Pro →
              </button>
            </div>
          </div>
          {menu ? <button type="button" aria-label="Close menu" className="min-h-full flex-1 bg-[#1c1733]/30 lg:hidden" onClick={() => setMenu(false)} /> : null}
        </aside>

        <div className="min-w-0">
          <header className="flex items-center gap-3 px-4 py-4 sm:px-6">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow-sm lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>
              <NavIcon name="home" />
            </button>
            <label className={`flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-4 shadow-sm ${dark ? "bg-[#221c3c]" : "bg-[#f3eeff]"}`}>
              <SearchIcon />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search meetings, people..."
                className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-[#b0aac4]"
              />
            </label>
            <button type="button" aria-label="Notifications" className={`relative grid h-11 w-11 place-items-center rounded-full shadow-sm ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
              <Bell />
              <i className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#ff4d6d]" />
            </button>
            <div className="relative">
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
                  <p className="mt-1 truncate text-[12px] text-[#8a84a8]">{email}</p>
                  <form action={logout} className="mt-3">
                    <button type="submit" className="text-[13px] font-bold text-[#6d4dff]">Log out</button>
                  </form>
                </div>
              ) : null}
            </div>
          </header>
          {children(dark)}
        </div>
      </div>
    </div>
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
    <svg width="36" height="36" viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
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
  if (name === "users") return <svg {...common}><circle cx="9" cy="9" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.4" /></svg>;
  if (name === "folder") return <svg {...common}><path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>;
  if (name === "gear") return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 16v.5M12 8a2.5 2.5 0 0 1 1.5 4c-.8.5-1.5.8-1.5 1.8" /></svg>;
}

function SearchIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b0aac4" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>;
}
function Bell() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>;
}
function Caret() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}
function Sun() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f5b942" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3.5" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></svg>;
}
function Moon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M16 3a8 8 0 1 0 5 13A9 9 0 0 1 16 3z" /></svg>;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "N";
}
