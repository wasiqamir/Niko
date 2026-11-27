"use client";

import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { RecordingPlay } from "@/components/recording-play";
import { deleteUpcomingMeeting, startInstantMeeting } from "@/app/actions/rooms";

export type DashMeeting = {
  code: string;
  title: string;
  month: string;
  day: string;
  time: string;
  badge: string;
  action: "Join" | "View";
};

export type DashFile = {
  id: string;
  code: string;
  name: string;
  size: string;
  who: string;
};

export type DashRecording = {
  code: string;
  title: string;
  length: string;
  ready: boolean;
};

function DeleteMeeting({ code }: { code: string }) {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void deleteUpcomingMeeting(code).finally(() => setPending(false));
      }}
      className="inline-flex h-8 shrink-0 items-center rounded-full px-2 text-[12px] font-bold text-[#e23b5a] disabled:opacity-50"
    >
      {pending ? "…" : "Delete"}
    </button>
  );
}

function MeetingLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <span className="flex w-full min-w-0 items-center gap-1.5">
      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#6d4dff]">{url}</span>
      <button
        type="button"
        className="shrink-0 rounded-full bg-[#f3eeff] px-2 py-0.5 text-[11px] font-bold text-[#6d4dff]"
        onClick={() => {
          void navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

export type DashStats = {
  meetings: string;
  people: string;
  time: string;
  rate: string;
};

export function DashboardScreen({
  name,
  email,
  upcoming,
  past,
  recordings,
  stats,
  next,
  weekCount,
  origin,
  mailed = false,
}: {
  name: string;
  email: string;
  upcoming: DashMeeting[];
  past: DashMeeting[];
  files: DashFile[];
  recordings: DashRecording[];
  stats: DashStats;
  next: DashMeeting | null;
  weekCount: number;
  origin: string;
  mailed?: boolean;
}) {
  const [query, setQuery] = useState("");
  const first = name.trim().split(/\s+/)[0] || name;
  const needle = query.trim().toLowerCase();
  const meetings = upcoming.filter((meeting) => meeting.title.toLowerCase().includes(needle));
  const pastMeetings = past.filter((meeting) => meeting.title.toLowerCase().includes(needle));
  const shownRecordings = recordings.filter((recording) => recording.title.toLowerCase().includes(needle));

  return (
    <AppShell name={name} email={email} current="dashboard" query={query} onQuery={setQuery}>
      {(dark) => (
          <main className="space-y-4 px-4 pb-8 sm:px-6">
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#6a4bff] via-[#7d5cff] to-[#b07cff] px-6 py-7 text-white sm:px-8">
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute -top-16 left-1/3 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
                <div className="absolute right-0 bottom-0 h-48 w-72 rounded-full bg-[#d8c7ff]/30 blur-2xl" />
              </div>
              <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div>
                  <h1 className="text-[2rem] font-extrabold tracking-[-0.04em] sm:text-[2.45rem]">Welcome back, {first}!</h1>
                  <p className="mt-2 max-w-md text-[14.5px] text-white/85">Plan your next meeting or check your upcoming sessions.</p>
                  <Link href="/meetings" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-bold text-[#1c1733] shadow-lg">
                    <VideoIcon />
                    Create a Meeting
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
                <HeroLaptop />
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat icon={<CalBadge />} value={stats.meetings} label="Total Meetings" delta="" stroke="#7c5cff" />
              <Stat icon={<PeopleBadge />} value={stats.people} label="People met" delta="" stroke="#5b8cff" />
              <Stat icon={<ClockBadge />} value={stats.time} label="Meeting Time" delta="" stroke="#3dcb8a" />
              <Stat icon={<StarBadge />} value={stats.rate} label="Success Rate" delta="" stroke="#f0b429" />
            </section>

            <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(220px,0.82fr)_minmax(220px,0.9fr)]">
              <article id="meetings" className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold">Upcoming Meetings</h2>
                  <a href="#meetings" className="text-[12.5px] font-bold text-[#6d4dff]">View All</a>
                </div>
                {mailed ? <p className="mt-3 rounded-2xl bg-[#e9fbf3] px-3 py-2 text-[13px] font-bold text-[#1f9d62]">Email sent to guest for joining.</p> : null}
                <ul className="mt-3 max-h-[16rem] divide-y divide-[#f1eef8] overflow-y-auto overscroll-y-contain pe-2 [scrollbar-color:#cfc6e6_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]">
                  {meetings.length === 0 ? <li className="py-6 text-[13px] text-[#8a84a8]">Nothing coming up.</li> : null}
                  {meetings.map((meeting) => (
                    <li key={meeting.code} className="flex items-start gap-3 py-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#f6f3ff] text-center leading-tight">
                        <span className="text-[9px] font-bold text-[#8a84a8]">{meeting.month}</span>
                        <span className="text-[14px] font-extrabold">{meeting.day}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block truncate text-[13.5px] font-bold">{meeting.title}</span>
                            <span className="mt-1 block text-[12px] text-[#8a84a8]">{meeting.time}</span>
                          </span>
                          <span className="flex w-[10.5rem] shrink-0 flex-col items-stretch gap-1.5 overflow-hidden sm:w-44">
                            <span className="flex items-center justify-end gap-1">
                              <Link href={`/room/${meeting.code}`} className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-bold sm:px-3 ${meeting.action === "Join" ? "bg-[#6d4dff] text-white" : "bg-[#f3eeff] text-[#6d4dff]"}`}>
                                {meeting.action === "Join" ? <VideoIcon small /> : null}
                                {meeting.action}
                              </Link>
                              <DeleteMeeting code={meeting.code} />
                            </span>
                            <MeetingLink url={`${origin}/room/${meeting.code}`} />
                          </span>
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className={`rounded-[24px] p-4 shadow-sm ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><Bolt /> Quick Actions</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <InstantMeeting icon={<VideoIcon />} />
                  <Action href="/meetings" icon={<CalBadge />} label="Schedule Meeting" />
                  <Action href="/coming-soon" icon={<PeopleBadge />} label="Invite Team" />
                  <Action href="/dashboard#files" icon={<FolderIcon />} label="Share Files" />
                </div>
              </article>

              <article id="calendar" className={`rounded-[24px] p-4 shadow-sm ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-extrabold">Next Event</h2>
                  <a href="#calendar" className="text-[12.5px] font-bold text-[#6d4dff]">View Calendar</a>
                </div>
                <div className="mt-6 text-center">
                  {next ? (
                    <>
                      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#f4efff] text-[#6d4dff]"><CalBadge /></div>
                      <p className="mt-4 text-[14px] font-extrabold">{next.title}</p>
                      <p className="mt-1 text-[12.5px] text-[#8a84a8]">{next.time}</p>
                      <Link href={`/room/${next.code}`} className="mt-4 inline-flex h-10 items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white">Join</Link>
                    </>
                  ) : (
                    <>
                      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#f4efff] text-[#6d4dff]"><CalBadge /></div>
                      <p className="mt-4 text-[14px] font-extrabold">No upcoming events</p>
                      <p className="mt-1 text-[12.5px] text-[#8a84a8]">Schedule a meeting to get started.</p>
                      <Link href="/meetings" className="mt-4 inline-flex h-10 items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white">Create Meeting</Link>
                    </>
                  )}
                </div>
              </article>
            </section>

            <section className="grid items-stretch gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><Bars /> Your Activity</h2>
                  <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${dark ? "bg-[#2c2548]" : "bg-[#f6f3ff] text-[#6f6a86]"}`}>Last 7 Days ▾</span>
                </div>
                <ActivityChart count={weekCount} />
              </article>
              <article className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#6d4dff] to-[#8a63ff] p-6 text-white">
                <div className="pointer-events-none absolute -right-6 bottom-0 h-40 w-40 rounded-full bg-white/10" aria-hidden="true" />
                <h2 className="relative text-[1.45rem] font-extrabold tracking-tight">Work Better Together</h2>
                <p className="relative mt-2 max-w-xs text-[13.5px] leading-6 text-white/85">Collaborate with your team, host meetings, and stay connected — all in one place.</p>
                <Link href="/coming-soon" className="relative mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-bold text-[#1c1733]">
                  Explore Team Features <span aria-hidden="true">→</span>
                </Link>
                <TeamOrbit />
              </article>
            </section>

            <section className="grid items-start gap-3 xl:grid-cols-2">
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <h2 className="text-[15px] font-extrabold">Past meetings</h2>
                <ul className="mt-3 h-[9rem] divide-y divide-[#f1eef8] overflow-y-auto overscroll-y-contain pe-2 [scrollbar-color:#cfc6e6_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]">
                  {pastMeetings.length === 0 ? <li className="py-6 text-[13px] text-[#8a84a8]">No past meetings yet.</li> : null}
                  {pastMeetings.map((meeting) => (
                    <li key={meeting.code} className="flex items-center gap-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold">{meeting.title}</span>
                        <span className="mt-0.5 block text-[12px] text-[#8a84a8]">{meeting.time}</span>
                      </span>
                      <Link href="/coming-soon" className="inline-flex h-8 items-center rounded-full bg-[#f3eeff] px-3 text-[12px] font-bold text-[#6d4dff]">View</Link>
                    </li>
                  ))}
                </ul>
              </article>
              <article id="files" className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
                <h2 className="text-[15px] font-extrabold">Files</h2>
                <Link href="/coming-soon" className="relative mt-3 flex h-[9rem] items-center gap-3 overflow-hidden rounded-[20px] bg-gradient-to-r from-[#6d4dff] via-[#7d5cff] to-[#9b7dff] px-4 text-white">
                  <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <span className="absolute -top-8 left-1/3 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
                    <span className="absolute right-[-1rem] bottom-[-1.5rem] h-24 w-24 rounded-full bg-[#d8c7ff]/30 blur-2xl" />
                  </span>
                  <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15">
                    <ClockMark />
                  </span>
                  <span className="relative min-w-0">
                    <span className="text-[10px] font-bold tracking-[0.16em] text-white/80 uppercase">Niko</span>
                    <span className="mt-1 block font-[family-name:var(--font-fraunces)] text-[1.45rem] leading-none tracking-[-0.04em]">Coming Soon</span>
                    <span className="mt-1.5 block text-[12px] leading-4 text-white/85">Shared files from your meetings will open here.</span>
                  </span>
                </Link>
              </article>
            </section>

            <section id="recordings" className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${dark ? "bg-[#221c3c]" : "bg-white"}`}>
              <h2 className="text-[15px] font-extrabold">Recordings</h2>
              <ul className="mt-3 divide-y divide-[#f1eef8]">
                {shownRecordings.length === 0 ? <li className="py-6 text-[13px] text-[#8a84a8]">Recordings from your meetings show up here.</li> : null}
                {shownRecordings.map((recording) => (
                  <li key={recording.code} className="flex flex-col gap-2 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-bold">{recording.title}</span>
                        <span className="text-[12px] text-[#8a84a8]">{recording.length}</span>
                      </span>
                      {recording.ready ? <RecordingPlay code={recording.code} /> : <span className="text-[12px] font-bold text-[#6d4dff]">Saving</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </main>
      )}
    </AppShell>
  );
}

function Stat({ icon, value, label, delta, stroke }: { icon: ReactNode; value: string; label: string; delta: string; stroke: string }) {
  return (
    <article className="rounded-[22px] bg-white p-4 text-[#1c1733] shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[#6d4dff]">{icon}</div>
          <p className="mt-3 text-[1.55rem] font-extrabold tracking-tight">{value}</p>
          <p className="text-[12.5px] text-[#8a84a8]">{label}</p>
        </div>
        <div className="text-right">
          {delta ? <p className="text-[12px] font-bold text-[#22a06b]">{delta}</p> : null}
          <Spark stroke={stroke} />
        </div>
      </div>
    </article>
  );
}

function InstantMeeting({ icon }: { icon: ReactNode }) {
  const [state, action, pending] = useActionState(startInstantMeeting, null);

  return (
    <form action={action} className="min-h-[92px]">
      <button
        type="submit"
        disabled={pending}
        className="grid h-full min-h-[92px] w-full place-items-center rounded-2xl bg-[#f7f4ff] px-2 py-3 text-center text-[#5c5678] disabled:opacity-60"
      >
        <span className="text-[#6d4dff]">{icon}</span>
        <span className="mt-2 text-[12px] font-bold leading-4 text-[#3d3758]">{pending ? "Starting…" : "Start Instant Meeting"}</span>
        {state?.error ? <span className="mt-1 text-[11px] font-semibold leading-4 text-[#c2415b]">{state.error}</span> : null}
      </button>
    </form>
  );
}

function Action({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link href={href} className="grid min-h-[92px] place-items-center rounded-2xl bg-[#f7f4ff] px-2 py-3 text-center text-[#5c5678]">
      <span className="text-[#6d4dff]">{icon}</span>
      <span className="mt-2 text-[12px] font-bold leading-4 text-[#3d3758]">{label}</span>
    </Link>
  );
}

function ActivityChart({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 640 220" className="mt-2 h-[210px] w-full" role="img" aria-label="Meetings over the last 7 days, peaking at 5">
      <line x1="48" y1="28" x2="610" y2="28" stroke="#f0ecf8" />
      <line x1="48" y1="88" x2="610" y2="88" stroke="#f0ecf8" />
      <line x1="48" y1="148" x2="610" y2="148" stroke="#f0ecf8" />
      <text x="8" y="32" fill="#b0aac4" fontSize="11">10</text>
      <text x="14" y="92" fill="#b0aac4" fontSize="11">5</text>
      <text x="14" y="152" fill="#b0aac4" fontSize="11">0</text>
      <path d="M70 112 C110 112 120 96 160 98 C210 100 220 118 270 112 C320 106 330 62 380 58 C430 54 440 100 490 96 C540 92 550 78 590 84 L590 148 L70 148 Z" fill="url(#activityFill)" />
      <path d="M70 112 C110 112 120 96 160 98 C210 100 220 118 270 112 C320 106 330 62 380 58 C430 54 440 100 490 96 C540 92 550 78 590 84" fill="none" stroke="#7c5cff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="380" cy="58" r="5" fill="#fff" stroke="#7c5cff" strokeWidth="3" />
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

function HeroLaptop() {
  const faces = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];
  return (
    <div className="relative hidden h-[168px] lg:block" aria-hidden="true">
      <span className="absolute top-2 left-2 grid h-12 w-12 place-items-center rounded-2xl bg-[#6d4dff] text-white shadow-lg"><VideoIcon /></span>
      <div className="absolute top-4 right-6 w-[230px] rounded-t-2xl bg-[#241c3d] p-1.5 shadow-2xl">
        <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl">
          {faces.map((src) => (
            <img key={src} src={src} alt="" className="h-[62px] w-full object-cover" />
          ))}
        </div>
      </div>
      <div className="absolute right-4 bottom-6 h-2.5 w-[250px] rounded-b-md bg-[#d5d8e2]" />
      <div className="absolute right-10 bottom-4 h-1.5 w-[190px] rounded-b-lg bg-[#c5c9d4]" />
      <span className="absolute top-0 right-0 text-xl text-white/80">✦</span>
      <span className="absolute right-0 bottom-8 h-10 w-14 rotate-12 rounded-xl bg-[#c4b5fd]/80" />
    </div>
  );
}

function TeamOrbit() {
  return (
    <div className="pointer-events-none absolute right-4 bottom-4 hidden h-28 w-28 sm:block" aria-hidden="true">
      <span className="absolute inset-2 rounded-full border border-white/30" />
      <span className="absolute top-1 left-8 h-8 w-8 rounded-full bg-white/80" />
      <span className="absolute right-2 bottom-6 h-8 w-8 rounded-full bg-[#d8ccff]" />
      <span className="absolute bottom-1 left-6 h-7 w-7 rounded-full bg-white/60" />
    </div>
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
function FolderIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 7h6l2 2h10v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>;
}
function ClockMark() {
  return (
    <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="none" stroke="#ffffff" strokeWidth="3" />
      <path d="M32 18v15l10 6" fill="none" stroke="#d8c7ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
