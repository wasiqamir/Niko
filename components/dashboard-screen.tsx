"use client";

import { useActionState, type ReactNode } from "react";
import Link from "next/link";
import { startInstantMeeting } from "@/app/actions/rooms";
import { useDashDark } from "@/components/app-shell";
import { ToastWatch } from "@/components/toast-watch";
import { DashHero } from "@/components/dash-hero";
import { MeetingJoin } from "@/components/meeting-join";
import type { DashMeeting, DashStats } from "@/lib/dashboard-types";

export function DashboardScreen({
  name,
  upcoming,
  past,
  stats,
  next,
  weekCount,
  mailed = false,
}: {
  name: string;
  upcoming: DashMeeting[];
  past: DashMeeting[];
  stats: DashStats;
  next: DashMeeting | null;
  weekCount: number;
  mailed?: boolean;
}) {
  const dark = useDashDark();
  const card = dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1c1733]";
  const muted = dark ? "text-[#c8c2de]" : "text-[#8a84a8]";
  const divide = dark ? "divide-[#3a3260]" : "divide-[#f1eef8]";
  const chip = dark ? "bg-[#2c2548] text-[#f6f3ff]" : "bg-[#f6f3ff] text-[#1c1733]";
  const tile = dark ? "bg-[#2a2444] text-[#d9d3f5]" : "bg-[#f7f4ff] text-[#5c5678]";
  return (
          <main className="space-y-4 px-4 pb-8 sm:px-6">
            <DashHero name={name} />

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat dark={dark} icon={<CalBadge />} value={stats.meetings} label="Total Meetings" hint="Every meeting on your account, upcoming and finished." stroke="#7c5cff" />
              <Stat dark={dark} icon={<PeopleBadge />} value={stats.people} label="People met" hint="People, besides you, who have a seat in your meetings." stroke="#5b8cff" />
              <Stat dark={dark} icon={<ClockBadge />} value={stats.time} label="Meeting Time" hint="Time you actually spent in your meetings." stroke="#3dcb8a" />
              <Stat dark={dark} icon={<StarBadge />} value={stats.rate} label="Success Rate" hint="How often your meetings finish as planned." stroke="#f0b429" />
            </section>

            <section className="grid items-stretch gap-3 xl:grid-cols-3">
              <article className={`relative flex max-h-56 flex-col overflow-hidden rounded-[24px] shadow-sm xl:max-h-none xl:min-h-0 ${card}`}>
                <div className="flex min-h-0 flex-1 flex-col p-4 xl:absolute xl:inset-0">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold">Upcoming Meetings</h2>
                  <Link href="/dashboard/meetings" className="text-[12.5px] font-bold text-[#6d4dff]">View All</Link>
                </div>
                {mailed ? <p className="mt-3 rounded-2xl bg-[#e9fbf3] px-3 py-2 text-[13px] font-bold text-[#1f9d62]">Email sent to guest for joining.</p> : null}
                <ul className={`mt-3 min-h-0 flex-1 divide-y overflow-y-auto overscroll-y-contain pe-2 [scrollbar-color:#cfc6e6_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin] ${divide}`}>
                  {upcoming.length === 0 ? <li className={`py-6 text-[13px] ${muted}`}>Nothing coming up.</li> : null}
                  {upcoming.map((meeting) => (
                    <li key={meeting.code} className="py-3">
                      <span className="block truncate text-[14px] font-bold">{meeting.title}</span>
                      <span className={`mt-0.5 block truncate text-[12.5px] ${muted}`}>{meeting.time}</span>
                    </li>
                  ))}
                </ul>
                </div>
              </article>

              <article className={`rounded-[24px] p-4 shadow-sm ${card}`}>
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><Bolt /> Quick Actions</h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <InstantMeeting tile={tile} icon={<VideoIcon />} />
                  <Action href="/meetings" tile={tile} icon={<CalBadge />} label="Schedule Meeting" />
                </div>
              </article>

              <article className={`relative flex max-h-56 flex-col overflow-hidden rounded-[24px] shadow-sm xl:max-h-none xl:min-h-0 ${card}`}>
                <div className="flex min-h-0 flex-1 flex-col p-4 xl:absolute xl:inset-0">
                <h2 className="text-[15px] font-extrabold">Next Events</h2>
                <div className="mt-2 grid min-h-0 flex-1 place-items-center text-center">
                  {next ? (
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-extrabold">{next.title}</p>
                      <p className={`mt-0.5 truncate text-[12px] ${muted}`}>{next.time}</p>
                      <MeetingJoin code={next.code} startAt={next.startAt} action={next.action} className="mt-2 inline-flex h-8 items-center rounded-full bg-[#6d4dff] px-3.5 text-[12.5px] font-bold text-white">Join</MeetingJoin>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[13.5px] font-extrabold">No upcoming events</p>
                      <Link href="/meetings" className="mt-2 inline-flex h-8 items-center rounded-full bg-[#6d4dff] px-3.5 text-[12.5px] font-bold text-white">Create Meeting</Link>
                    </div>
                  )}
                </div>
                </div>
              </article>
            </section>

            <section className="grid items-stretch gap-3 xl:grid-cols-2">
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><Bars /> Your Activity</h2>
                  <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${chip}`}>Last 7 Days</span>
                </div>
                <ActivityChart count={weekCount} dark={dark} />
              </article>
              <article className={`relative flex max-h-80 flex-col overflow-hidden rounded-[24px] shadow-sm xl:max-h-none xl:min-h-0 ${card}`}>
                <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 xl:absolute xl:inset-0">
                <h2 className="text-[15px] font-extrabold">Past meetings</h2>
                <ul className={`mt-3 min-h-0 flex-1 divide-y overflow-y-auto overscroll-y-contain pe-2 [scrollbar-color:#cfc6e6_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin] ${divide}`}>
                  {past.length === 0 ? <li className={`py-6 text-[13px] ${muted}`}>No past meetings yet.</li> : null}
                  {past.map((meeting) => (
                    <li key={meeting.code} className="py-3">
                      <span className="block truncate text-[13.5px] font-bold">{meeting.title}</span>
                      <span className={`mt-0.5 block text-[12px] ${muted}`}>{meeting.time}</span>
                    </li>
                  ))}
                </ul>
                </div>
              </article>
            </section>

            <section className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
              <h2 className="text-[15px] font-extrabold">Recordings</h2>
              <div className={`mt-4 rounded-[20px] border border-dashed px-4 py-8 text-center ${dark ? "border-[#5b4d93] bg-[#1b1633]" : "border-[#d9d0f5] bg-[#f8f5ff]"}`}>
                <p className="text-[15px] font-extrabold">This Feature will be Available in Pro Version</p>
                <p className={`mx-auto mt-1 max-w-sm text-[13px] ${muted}`}>Meeting recordings will open here once Pro is on your account.</p>
              </div>
            </section>
          </main>
  );
}

function Stat({ dark, icon, value, label, hint, stroke }: { dark: boolean; icon: ReactNode; value: string; label: string; hint: string; stroke: string }) {
  return (
    <article className={`rounded-[22px] p-4 shadow-sm ${dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1c1733]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="group relative inline-flex text-[#6d4dff]">
            {icon}
            <span role="tooltip" className="pointer-events-none absolute top-full left-0 z-20 mt-2 w-44 rounded-2xl bg-[#1c1733] px-2.5 py-2 text-[11px] font-semibold leading-4 text-white opacity-0 shadow-lg transition group-hover:opacity-100">
              {hint}
            </span>
          </span>
          <p className="mt-3 text-[1.55rem] font-extrabold tracking-tight">{value}</p>
          <p className={`text-[12.5px] ${dark ? "text-[#c8c2de]" : "text-[#8a84a8]"}`}>{label}</p>
        </div>
        <Spark stroke={stroke} />
      </div>
    </article>
  );
}

function InstantMeeting({ icon, tile }: { icon: ReactNode; tile: string }) {
  const [state, action, pending] = useActionState(startInstantMeeting, null);

  return (
    <form action={action}>
      <button
        type="submit"
        disabled={pending}
        className={`grid min-h-[4.75rem] w-full place-items-center rounded-2xl px-2 py-2 text-center disabled:opacity-60 ${tile}`}
      >
        <span className="text-[#6d4dff]">{icon}</span>
        <span className="mt-2 text-[12px] font-bold leading-4">{pending ? "Starting…" : "Start Instant Meeting"}</span>
        <ToastWatch message={state?.error} />
        {state?.error ? <span className="mt-1 text-[11px] font-semibold leading-4 text-[#c2415b]">{state.error}</span> : null}
      </button>
    </form>
  );
}

function Action({ href, icon, label, tile }: { href: string; icon: ReactNode; label: string; tile: string }) {
  return (
    <Link href={href} className={`grid min-h-[4.75rem] place-items-center rounded-2xl px-2 py-2 text-center ${tile}`}>
      <span className="text-[#6d4dff]">{icon}</span>
      <span className="mt-2 text-[12px] font-bold leading-4">{label}</span>
    </Link>
  );
}

function ActivityChart({ count, dark }: { count: number; dark: boolean }) {
  const grid = dark ? "#3a3260" : "#f0ecf8";
  return (
    <svg viewBox="0 0 640 192" className="mt-1 block h-auto w-full" role="img" aria-label={`Meetings over the last 7 days, ${count}`}>
      <line x1="48" y1="28" x2="610" y2="28" stroke={grid} />
      <line x1="48" y1="88" x2="610" y2="88" stroke={grid} />
      <line x1="48" y1="148" x2="610" y2="148" stroke={grid} />
      <text x="8" y="32" fill="#b0aac4" fontSize="11">10</text>
      <text x="14" y="92" fill="#b0aac4" fontSize="11">5</text>
      <text x="14" y="152" fill="#b0aac4" fontSize="11">0</text>
      <path d="M70 112 C110 112 120 96 160 98 C210 100 220 118 270 112 C320 106 330 62 380 58 C430 54 440 100 490 96 C540 92 550 78 590 84 L590 148 L70 148 Z" fill="url(#activityFill)" />
      <path d="M70 112 C110 112 120 96 160 98 C210 100 220 118 270 112 C320 106 330 62 380 58 C430 54 440 100 490 96 C540 92 550 78 590 84" fill="none" stroke="#7c5cff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="380" cy="58" r="5" fill={dark ? "#221c3c" : "#fff"} stroke="#7c5cff" strokeWidth="3" />
      <g>
        <rect x="332" y="18" width="92" height="26" rx="8" fill="#1c1733" />
        <text x="378" y="35" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">{count} Meetings</text>
      </g>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, index) => (
        <text key={day} x={70 + index * 86} y="176" textAnchor="middle" fill="#8a84a8" fontSize="12">{day}</text>
      ))}
      <defs>
        <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#7c5cff" stopOpacity="0.02" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Spark({ stroke }: { stroke: string }) {
  return (
    <svg width="74" height="32" viewBox="0 0 74 32" aria-hidden="true" className="mt-3">
      <path d="M2 22 C10 22 12 14 20 16 C30 18 32 24 42 18 C52 12 54 8 72 6" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function VideoIcon({ small = false }: { small?: boolean }) {
  const size = small ? 12 : 16;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="7" width="12" height="10" rx="2" /><path d="m15 11 6-3v8l-6-3z" /></svg>;
}
function CalBadge() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3.5v4M16 3.5v4" /></svg>;
}
function PeopleBadge() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="9" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.3" /></svg>;
}
function ClockBadge() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></svg>;
}
function StarBadge() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m12 3 2.4 5.4L20 9.2l-4 3.8.9 5.8L12 16.8 7.1 18.8 8 13 4 9.2l5.6-.8z" /></svg>;
}
function Bolt() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="#7c5cff" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
}
function Bars() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7c5cff" strokeWidth="1.8" aria-hidden="true"><path d="M4 19V10M10 19V5M16 19v-7M22 19H2" /></svg>;
}
