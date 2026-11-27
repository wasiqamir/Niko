"use client";

import { useState, type ReactNode } from "react";
import { useActionState } from "react";
import { createHostMeeting, type RoomFormState } from "@/app/actions/rooms";
import { AppShell } from "@/components/app-shell";
import { parseDateKey, todayKey, zonedDate, zonedParts } from "@/lib/time";

const FACES = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];

export function CreateMeetingPage({ name, email, defaultDate }: { name: string; email: string; defaultDate: string }) {
  return (
    <AppShell name={name} email={email} current="create">
      {(dark) => <CreateMeetingScreen defaultDate={defaultDate} dark={dark} />}
    </AppShell>
  );
}

export function CreateMeetingScreen({ defaultDate, dark }: { defaultDate: string; dark: boolean }) {
  const [title, setTitle] = useState("");
  const [participants, setParticipants] = useState<string[]>([""]);
  const [guestNote, setGuestNote] = useState("");
  const [videoOn, setVideoOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [locked, setLocked] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("10:00");
  const [timeNote, setTimeNote] = useState("");
  const today = todayKey();
  const nowParts = zonedParts(new Date());
  const minTime = `${String(nowParts.hour).padStart(2, "0")}:${String(nowParts.minute).padStart(2, "0")}`;
  const [state, formAction, pending] = useActionState(createHostMeeting, {} as RoomFormState);
  const card = dark ? "bg-[#221c3c]" : "bg-white";
  const line = dark ? "border-[#3a3260]" : "border-[#ece7f5]";
  const muted = dark ? "text-[#b7b0d4]" : "text-[#8b84a8]";

  function setParticipant(index: number, value: string) {
    setParticipants((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
    setGuestNote("");
  }

  return (
    <main className="relative px-4 pb-10 sm:px-6">
      <div className="pointer-events-none absolute top-0 right-0 h-80 w-80 rounded-full bg-[#efe7ff] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-40 right-24 h-56 w-56 rounded-full bg-[#f7e9ff] blur-3xl" aria-hidden="true" />
      <div className="relative grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
        <section>
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#efe8ff] text-[#6d4dff]">
              <VideoGlyph />
            </span>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.04em] text-[#5b46f0] sm:text-[2.35rem]">Create a Meeting</h1>
          </div>
          <p className={`mt-2 flex items-center gap-2 text-[13.5px] ${muted}`}>
            <PlanGlyph />
            Plan your meeting, invite your team, and get started in seconds.
          </p>

          <form
            id="host"
            action={(formData) => {
              if (!isUpcoming(date, startTime)) {
                setTimeNote("Choose an upcoming time. Past times can't be scheduled.");
                return;
              }
              setTimeNote("");
              const emails = formData.getAll("guests").map(String).map((email) => email.trim().toLowerCase()).filter(Boolean);
              if (emails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
                setGuestNote("Enter a valid email.");
                return;
              }
              if (new Set(emails).size !== emails.length) {
                setGuestNote("That email is already added.");
                return;
              }
              if (emails.length > 7) {
                setGuestNote("A room holds 8 people, including you.");
                return;
              }
              formAction(formData);
            }}
            className={`mt-5 rounded-[28px] p-5 shadow-[0_18px_50px_rgba(90,70,160,0.08)] sm:p-6 ${card}`}
          >
            <Section n={1} title="Meeting Details" />
            <div className="mt-4">
              <FieldLabel>
                Meeting Name <span className="text-[#ff4d6d]">*</span>
              </FieldLabel>
              <Field icon={<CalMini />} className={line}>
                <input
                  name="title"
                  required
                  minLength={2}
                  maxLength={80}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Team Sync, Project Review..."
                  className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-[#b7b0cc]"
                />
              </Field>
            </div>

            <label className="mt-4 block">
              <span className="text-[13px] font-bold">Description (Optional)</span>
              <span className={`mt-2 flex min-h-[88px] items-start gap-2 rounded-2xl border px-3 py-3 ${line}`}>
                <DocMini />
                <textarea
                  rows={2}
                  placeholder="Add a short description..."
                  className="min-h-[64px] w-full resize-none bg-transparent text-[13.5px] outline-none placeholder:text-[#b7b0cc]"
                />
              </span>
            </label>

            <div className="mt-6">
              <Section n={2} title="Date & Time" />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Field icon={<CalMini />} className={line}>
                  <input
                    name="date"
                    type="date"
                    required
                    min={today}
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value);
                      setTimeNote("");
                    }}
                    className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold outline-none"
                  />
                </Field>
                <Field icon={<ClockMini />} className={line}>
                  <input
                    name="startTime"
                    type="time"
                    required
                    min={date === today ? minTime : undefined}
                    value={startTime}
                    onChange={(event) => {
                      setStartTime(event.target.value);
                      setTimeNote("");
                    }}
                    className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold outline-none"
                  />
                </Field>
                <Field icon={<GlobeMini />} className={line}>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">Pakistan Time (PKT)</span>
                </Field>
              </div>
              <div className="mt-3">
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#6d4dff] px-3 text-[12.5px] font-bold text-white">
                  <Check /> 40 min
                </span>
              </div>
              {timeNote ? <p className="mt-2 text-[12px] font-semibold text-[#c2415b]">{timeNote}</p> : null}
            </div>

            <div className="mt-6">
              <Section n={3} title="Participants" />
              <div className="mt-4 space-y-2">
                {participants.map((email, index) => (
                  <div key={index} className={`flex h-12 items-center gap-2 rounded-2xl border px-3 ${line}`}>
                    <PeopleMini />
                    <input
                      type="email"
                      name="guests"
                      value={email}
                      onChange={(event) => setParticipant(index, event.target.value)}
                      placeholder="Invite people by email"
                      className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-[#b7b0cc]"
                    />
                    {index > 0 ? (
                      <button
                        type="button"
                        onClick={() => setParticipants((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="text-[12px] font-bold text-[#6d4dff]"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {participants.length < 7 ? (
                <button
                  type="button"
                  onClick={() => setParticipants((current) => [...current, ""])}
                  className="mt-3 text-[13px] font-bold text-[#6d4dff]"
                >
                  Add another participant
                </button>
              ) : null}
              {guestNote ? <p className="mt-2 text-[12px] font-semibold text-[#c2415b]">{guestNote}</p> : null}
              <p className={`mt-3 text-[12.5px] font-semibold ${muted}`}>You can invite up to 7 people. A Niko account is optional.</p>
            </div>

            <div className="mt-6">
              <Section n={4} title="Meeting Settings" />
              <input type="hidden" name="startVideo" value={videoOn ? "1" : "0"} />
              <input type="hidden" name="startMic" value={micOn ? "1" : "0"} />
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <CheckRow checked={videoOn} onChange={setVideoOn} icon={<VideoGlyph small />} label="Video On" />
                <CheckRow checked={micOn} onChange={setMicOn} icon={<Mic />} label="Mic On" />
                <span className="inline-flex items-center gap-2 text-[13px] font-bold">
                  <Lock /> Require Password
                  <button
                    type="button"
                    role="switch"
                    aria-checked={locked}
                    onClick={() => setLocked((on) => !on)}
                    className={`relative h-6 w-11 rounded-full ${locked ? "bg-[#6d4dff]" : "bg-[#e4def3]"}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${locked ? "left-5" : "left-0.5"}`} />
                  </button>
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6a4bff] to-[#7d5cff] text-[14px] font-extrabold text-white shadow-[0_12px_24px_rgba(109,77,255,0.28)] disabled:opacity-60"
            >
              <CalMini light />
              {pending ? "Saving…" : "Create Meeting"}
              <span aria-hidden="true">→</span>
            </button>
            {state.error ? <p className="mt-3 text-[13px] font-semibold text-[#c2415b]">{state.error}</p> : null}
          </form>
        </section>

        <aside className="xl:pt-8">
          <p className="mb-4 hidden items-center justify-end gap-3 font-[family-name:var(--font-fraunces)] text-[1.35rem] text-[#6d4dff] italic xl:flex">
            <Arrow />
            Connect. Collaborate. Achieve.
          </p>
          <div className={`relative overflow-hidden rounded-[28px] p-5 shadow-[0_18px_50px_rgba(90,70,160,0.08)] ${card}`}>
            <div className="pointer-events-none absolute -top-10 right-0 h-40 w-40 rounded-full bg-[#efe7ff]" aria-hidden="true" />
            <p className="relative inline-flex items-center gap-2 text-[12.5px] font-bold text-[#6d4dff]">
              <Eye /> Meeting Preview
            </p>
            <h2 className="relative mt-4 text-center text-[1.45rem] font-extrabold tracking-tight">Your meeting is ready!</h2>
            <p className={`relative mt-1 text-center text-[13px] ${muted}`}>
              {title.trim() || "Share the link or start the meeting anytime."}
            </p>
            <PreviewLaptop />
            <div className={`relative mt-4 flex items-center gap-2 rounded-2xl border p-2 ${line}`}>
              <span className={`min-w-0 flex-1 truncate px-2 text-[12.5px] font-semibold ${muted}`}>
                <LinkGlyph /> Link appears after you create it
              </span>
              <button
                type="button"
                onClick={() => setCopyNote("The link is ready after you create the meeting.")}
                className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[#6d4dff] px-3 text-[12.5px] font-bold text-white"
              >
                Copy Link
              </button>
            </div>
            {copyNote ? <p className="relative mt-2 text-center text-[12px] font-semibold text-[#6d4dff]">{copyNote}</p> : null}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            <Tile icon={<Bolt />} label={"Instant\nJoin"} tint="bg-[#f3eeff] text-[#6d4dff]" />
            <Tile icon={<Shield />} label={"Secure\n& Private"} tint="bg-[#e9fbf3] text-[#1f9d62]" />
            <Tile icon={<PeopleMini />} label={"Invite\nTeam"} tint="bg-[#f3eeff] text-[#6d4dff]" />
            <Tile icon={<CalMini />} label={"Add to\nCalendar"} tint="bg-[#f4f1fb] text-[#6f6a86]" />
          </div>
        </aside>
      </div>
    </main>
  );
}

function Section({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2 text-[15px] font-extrabold">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#efe8ff] text-[12px] font-extrabold text-[#6d4dff]">{n}</span>
      {title}
    </h2>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="mb-2 block text-[13px] font-bold">{children}</span>;
}

function Field({ icon, className, children }: { icon: ReactNode; className: string; children: ReactNode }) {
  return (
    <span className={`flex h-12 items-center gap-2 rounded-2xl border px-3 ${className}`}>
      <span className="text-[#9a93b5]">{icon}</span>
      {children}
    </span>
  );
}

function CheckRow({
  checked,
  onChange,
  icon,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-[13px] font-bold">
      <span className="text-[#6d4dff]">{icon}</span>
      {label}
      <span className={`grid h-5 w-5 place-items-center rounded-md ${checked ? "bg-[#6d4dff] text-white" : "border border-[#d9d3ea]"}`}>
        {checked ? <Check /> : null}
      </span>
    </button>
  );
}

function Tile({ icon, label, tint }: { icon: ReactNode; label: string; tint: string }) {
  return (
    <div className="grid place-items-center rounded-2xl bg-white px-1 py-3 text-center shadow-sm">
      <span className={`grid h-10 w-10 place-items-center rounded-2xl ${tint}`}>{icon}</span>
      <span className="mt-2 text-[11px] leading-4 font-bold whitespace-pre-line text-[#3d3758]">{label}</span>
    </div>
  );
}

function PreviewLaptop() {
  return (
    <div className="relative mx-auto mt-5 w-full max-w-[320px]" aria-hidden="true">
      <span className="absolute -top-2 -left-2 text-2xl text-[#d8ccff]">✦</span>
      <span className="absolute -top-1 -right-1 text-2xl text-[#d8ccff]">✦</span>
      <div className="rounded-t-[22px] bg-[#241c3d] p-2 shadow-2xl">
        <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl">
          {FACES.map((src) => (
            <img key={src} src={src} alt="" className="h-[92px] w-full object-cover" />
          ))}
        </div>
        <div className="mt-2 flex items-center justify-center gap-2 pb-1">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-white"><Mic /></span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-white"><VideoGlyph small /></span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-white"><Chat /></span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-[12px] font-bold text-white">···</span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#ff4d6d] text-white"><Phone /></span>
        </div>
      </div>
      <div className="mx-auto h-2.5 w-[92%] rounded-b-md bg-[#d9dce6]" />
      <div className="mx-auto h-1.5 w-[70%] rounded-b-lg bg-[#c5c9d4]" />
    </div>
  );
}

function VideoGlyph({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 20;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="7" width="12" height="10" rx="2" />
      <path d="m15 11 6-3v8l-6-3z" />
    </svg>
  );
}
function PlanGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 6h14M5 12h9M5 18h6" /></svg>;
}
function CalMini({ light = false }: { light?: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={light ? "white" : "currentColor"} strokeWidth="1.8" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4" />
    </svg>
  );
}
function ClockMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></svg>;
}
function GlobeMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M3 12h18M12 4c2.5 2.5 2.5 13 0 16M12 4c-2.5 2.5-2.5 13 0 16" /></svg>;
}
function DocMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9a93b5" strokeWidth="1.8" aria-hidden="true"><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v6h6" /></svg>;
}
function PeopleMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="9" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.3" /></svg>;
}
function isUpcoming(date: string, time: string) {
  if (!parseDateKey(date)) return false;
  const match = time.match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return false;
  const [year, month, day] = date.split("-").map(Number);
  return zonedDate(year, month, day, hour, minute).getTime() >= Date.now() - 60_000;
}

function Check() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m5 12 5 5L20 7" /></svg>;
}
function Mic() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" /></svg>;
}
function Lock() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
}
function Eye() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></svg>;
}
function LinkGlyph() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mr-1 inline" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" /><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" /></svg>;
}
function Chat() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 16.5 3 20l4-1.5A9 9 0 1 0 5 16.5z" /></svg>;
}
function Phone() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4c0 1-1 2-2 2C10 20 4 14 4 5c0-1 1-2 3-2z" /></svg>;
}
function Bolt() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
}
function Shield() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3 5 6v6c0 5 3.2 7.6 7 9 3.8-1.4 7-4 7-9V6z" /></svg>;
}
function Arrow() {
  return (
    <svg width="74" height="28" viewBox="0 0 74 28" fill="none" aria-hidden="true">
      <path d="M2 20c18-2 28-16 48-16" stroke="#c4b5fd" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M44 2c6 2 10 6 12 10" stroke="#c4b5fd" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
