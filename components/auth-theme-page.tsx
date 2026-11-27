"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";

const AuthDark = createContext(false);

export function useAuthDark() {
  return useContext(AuthDark);
}

export function AuthThemePage({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const dark = theme === "dark";

  useEffect(() => {
    setTheme(window.localStorage.getItem("niko-theme") === "dark" ? "dark" : "light");
  }, []);

  function chooseTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    window.localStorage.setItem("niko-theme", next);
  }

  return (
    <AuthDark.Provider value={dark}>
    <div className={`relative min-h-dvh font-[family-name:var(--font-jakarta)] ${dark ? "bg-[#16122b] text-[#f6f3ff]" : "bg-[#efeaff] text-[#1a1333]"}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className={`absolute -left-24 top-10 h-72 w-72 rounded-full blur-3xl ${dark ? "bg-[#3a2a78]/50" : "bg-[#d9ccff]"}`} />
        <div className={`absolute top-0 right-[-4rem] h-80 w-80 rounded-full blur-3xl ${dark ? "bg-[#4c2ea8]/40" : "bg-[#c4b5fd]/80"}`} />
      </div>
      <header className="relative flex h-[72px] items-center justify-between px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-[16px] font-extrabold">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#7c5cff] to-[#6d4dff] text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4" y="5" width="16" height="15" rx="2" stroke="white" strokeWidth="1.8" />
              <path d="M4 10h16M8 3.5v4M16 3.5v4" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          Niko
        </Link>
        <button
          type="button"
          onClick={chooseTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          className={`grid h-11 w-11 place-items-center rounded-full shadow-sm ${dark ? "bg-[#221c3c] text-[#ffd56a]" : "bg-white text-[#6d4dff]"}`}
        >
          {dark ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>
      <main className="relative mx-auto flex w-full max-w-lg items-start px-4 pt-4 pb-12 sm:items-center sm:pt-8">
        <section className={`w-full rounded-[28px] p-6 shadow-[0_20px_60px_rgb(90_70_180_/_0.12)] sm:p-8 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
          {children}
        </section>
      </main>
    </div>
    </AuthDark.Provider>
  );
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
