"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useActionState } from "react";
import { createHostMeeting, type RoomFormState } from "@/app/actions/rooms";
import { useDashDark } from "@/components/app-shell";
import { ToastWatch } from "@/components/toast-watch";
import { parseDateKey, todayKey, zonedDate, zonedParts } from "@/lib/time";

const FACES = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];
const DRAFT_KEY = "niko-meeting-draft";
const FILL = "Please fill this to proceeds.";
const quiet =
  "bg-transparent outline-none selection:bg-[#e4dcff] selection:text-[#1c1733] focus:border-transparent! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-transparent! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!";

type Gap = "" | "title" | "date" | "time";

export function CreateMeetingScreen({ defaultDate }: { defaultDate: string }) {
  const dark = useDashDark();
  const [seed] = useState(() => seedDraft(defaultDate));
  const [title, setTitle] = useState(seed.title);
  const [description, setDescription] = useState(seed.description);
  const [participants, setParticipants] = useState<string[]>(seed.participants);
  const [guestNote, setGuestNote] = useState("");
  const [videoOn, setVideoOn] = useState(seed.videoOn);
  const [micOn, setMicOn] = useState(seed.micOn);
  const [date, setDate] = useState(seed.date);
  const [startTime, setStartTime] = useState(seed.startTime);
  const [timeNote, setTimeNote] = useState("");
  const [gap, setGap] = useState<Gap>("");
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const today = todayKey();
  const earliest = date === today ? nextOpenTime(date) : undefined;
  const [state, formAction, pending] = useActionState(createHostMeeting, {} as RoomFormState);
  const card = dark ? "bg-[#221c3c]" : "bg-white";
  const line = dark ? "border-[#3a3260]" : "border-[#ece7f5]";
  const muted = dark ? "text-[#b7b0d4]" : "text-[#8b84a8]";

  useEffect(() => {
    if (startTime && isUpcoming(date, startTime)) return;
    setStartTime(nextOpenTime(date));
  }, [date, startTime]);

  useEffect(() => {
    writeDraft({ title, description, participants, date, startTime, videoOn, micOn });
  }, [title, description, participants, date, startTime, videoOn, micOn]);

  useEffect(() => {
    if (!state.error) return;
    writeDraft({ title, description, participants, date, startTime, videoOn, micOn });
  }, [state.error, title, description, participants, date, startTime, videoOn, micOn]);

  function setParticipant(index: number, value: string) {
    setParticipants((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
    setGuestNote("");
  }

  function pointAt(field: Gap) {
    setGap(field);
    const node = field === "title" ? titleRef.current : field === "date" ? dateRef.current : timeRef.current;
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
    node?.focus();
  }

  return (
    <main className="relative px-4 pb-10 sm:px-6">
      <div className="pointer-events-none absolute top-0 right-0 h-80 w-80 rounded-full bg-[#efe7ff] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-40 right-24 h-56 w-56 rounded-full bg-[#f7e9ff] blur-3xl" aria-hidden="true" />
      <div className="grid items-stretch gap-x-6 gap-y-4 xl:grid-cols-2">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#efe8ff] text-[#6d4dff] sm:h-12 sm:w-12">
              <VideoGlyph />
            </span>
            <h1 className="text-[1.7rem] font-extrabold tracking-[-0.04em] text-[#5b46f0] sm:text-[2.15rem]">Create a Meeting</h1>
          </div>
          <p className={`mt-2 flex items-center gap-2 text-[13.5px] ${muted}`}>
            <PlanGlyph />
            Plan your meeting, invite your team, and get started in seconds.
          </p>
        </div>
        <p className="mb-1 hidden items-end justify-end gap-3 font-[family-name:var(--font-fraunces)] text-[1.35rem] text-[#6d4dff] italic xl:flex">
          <Arrow />
          Connect. Collaborate. Achieve.
        </p>

        <div className="relative min-h-0 xl:h-full">
          <div className={`flex flex-col overflow-hidden rounded-[28px] p-3 shadow-[0_18px_50px_rgba(90,70,160,0.08)] sm:p-4 xl:absolute xl:inset-0 ${card}`}>
          <form
            id="host"
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey) return;
              const target = event.target;
              if (!(target instanceof HTMLElement) || !target.matches("[data-step]")) return;
              event.preventDefault();
              const fields = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-step]")];
              const next = fields[fields.indexOf(target) + 1];
              if (next) next.focus();
              else event.currentTarget.querySelector<HTMLElement>("button[type=submit]")?.focus();
            }}
            action={(formData) => {
              if (title.trim().length < 2) {
                pointAt("title");
                return;
              }
              if (!date) {
                pointAt("date");
                return;
              }
              if (!startTime) {
                pointAt("time");
                return;
              }
              if (!isUpcoming(date, startTime)) {
                setTimeNote("Choose an upcoming time. Past times can't be scheduled.");
                timeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                timeRef.current?.focus();
                return;
              }
              setGap("");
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
              localStorage.removeItem(DRAFT_KEY);
              formAction(formData);
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain rounded-[20px] px-2 py-1 [scrollbar-color:#c4b6ff_transparent] [scrollbar-width:thin] sm:px-3"
          >
            <Section n={1} title="Meeting Details" />
            <div className="mt-4">
              <FieldLabel>
                Meeting Name <span className="text-[#ff4d6d]">*</span>
              </FieldLabel>
              <Field icon={<CalMini />} className={gap === "title" ? "border-[#e23b5a]" : line}>
                <input
                  ref={titleRef}
                  data-step
                  name="title"
                  maxLength={80}
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (gap === "title") setGap("");
                  }}
                  placeholder="e.g. Team Sync, Project Review..."
                  aria-invalid={gap === "title"}
                  className={`min-w-0 flex-1 text-[13.5px] placeholder:text-[#b7b0cc] ${quiet}`}
                />
              </Field>
              {gap === "title" ? <p className="mt-1.5 text-[12.5px] font-semibold text-[#e23b5a]">{FILL}</p> : null}
            </div>

            <label className="mt-4 block">
              <span className="text-[13px] font-bold">Description (Optional)</span>
              <span className={`mt-2 flex min-h-[88px] items-start gap-2 rounded-2xl border px-3 py-3 focus-within:border-[#c4b6ff] ${line}`}>
                <DocMini />
                <textarea
                  data-step
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Add a short description..."
                  className={`min-h-[64px] w-full resize-none text-[13.5px] placeholder:text-[#b7b0cc] ${quiet}`}
                />
              </span>
            </label>

            <div className="mt-6">
              <Section n={2} title="Date & Time" />
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block min-w-0">
                  <FieldLabel>
                    Date <span className="text-[#ff4d6d]">*</span>
                  </FieldLabel>
                  <Field icon={<CalMini />} className={gap === "date" ? "border-[#e23b5a]" : line}>
                    <input
                      ref={dateRef}
                      data-step
                      name="date"
                      type="date"
                      min={today}
                      value={date}
                      onChange={(event) => {
                        setDate(event.target.value);
                        setTimeNote("");
                        if (gap === "date") setGap("");
                      }}
                      aria-invalid={gap === "date"}
                      className={`min-w-0 flex-1 text-[13px] font-semibold ${dark ? "[color-scheme:dark]" : ""} ${quiet}`}
                    />
                  </Field>
                  {gap === "date" ? <p className="mt-1.5 text-[12.5px] font-semibold text-[#e23b5a]">{FILL}</p> : null}
                </label>
                <label className="block min-w-0">
                  <FieldLabel>
                    Time <span className="text-[#ff4d6d]">*</span>
                  </FieldLabel>
                  <Field icon={<ClockMini />} className={gap === "time" ? "border-[#e23b5a]" : line}>
                    <input
                      ref={timeRef}
                      data-step
                      name="startTime"
                      type="time"
                      step={60}
                      min={earliest}
                      value={startTime}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (gap === "time") setGap("");
                        if (value && !isUpcoming(date, value)) {
                          setTimeNote("Choose an upcoming time. Past times can't be scheduled.");
                          setStartTime(nextOpenTime(date));
                          return;
                        }
                        setTimeNote("");
                        setStartTime(value);
                      }}
                      aria-invalid={gap === "time"}
                      className={`min-w-0 flex-1 text-[13px] font-semibold ${dark ? "[color-scheme:dark]" : ""} ${quiet}`}
                    />
                  </Field>
                  {gap === "time" ? <p className="mt-1.5 text-[12.5px] font-semibold text-[#e23b5a]">{FILL}</p> : null}
                </label>
              </div>
              <div className="mt-3">
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#6d4dff] px-3 text-[12.5px] font-bold text-white">
                  <Check /> 15 min
                </span>
              </div>
              {timeNote ? <p className="mt-2 text-[12px] font-semibold text-[#c2415b]">{timeNote}</p> : null}
            </div>

            <div className="mt-6">
              <Section n={3} title="Participants" />
              <div className="mt-4 space-y-2">
                {participants.map((email, index) => (
                  <div key={index} className={`flex h-12 items-center gap-2 rounded-2xl border px-3 focus-within:border-[#c4b6ff] ${line}`}>
                    <PeopleMini />
                    <input
                      data-step
                      type="email"
                      name="guests"
                      value={email}
                      onChange={(event) => setParticipant(index, event.target.value)}
                      placeholder="Invite people by email"
                      className={`min-w-0 flex-1 text-[13.5px] placeholder:text-[#b7b0cc] ${quiet}`}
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
              <p className={`mt-3 text-[12.5px] ${muted}`}>This is how you join. You can still turn the mic and camera on or off from the meeting controls.</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <CheckRow checked={videoOn} onChange={setVideoOn} icon={<VideoGlyph small />} label="Video On" />
                <CheckRow checked={micOn} onChange={setMicOn} icon={<Mic />} label="Mic On" />
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6a4bff] to-[#7d5cff] text-[14px] font-extrabold text-white disabled:opacity-60"
            >
              <CalMini light />
              {pending ? "Saving…" : "Create Meeting"}
              <span aria-hidden="true">→</span>
            </button>
            <ToastWatch message={state.error} />
            {state.error ? <p className="mt-3 text-[13px] font-semibold text-[#c2415b]">{state.error}</p> : null}
          </form>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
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
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile icon={<Bolt />} label={"Instant\nJoin"} tint="bg-[#f3eeff] text-[#6d4dff]" />
            <Tile icon={<Shield />} label={"Secure\n& Private"} tint="bg-[#e9fbf3] text-[#1f9d62]" />
            <Tile icon={<PeopleMini />} label={"Invite\nTeam"} tint="bg-[#f3eeff] text-[#6d4dff]" />
            <Tile icon={<CalMini />} label={"Add to\nCalendar"} tint="bg-[#f4f1fb] text-[#6f6a86]" />
          </div>
        </div>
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
    <span className={`flex h-12 items-center gap-2 rounded-2xl border px-3 focus-within:border-[#c4b6ff] ${className}`}>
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
function DocMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9a93b5" strokeWidth="1.8" aria-hidden="true"><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v6h6" /></svg>;
}
function PeopleMini() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="9" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.3" /></svg>;
}
function nextOpenTime(date: string) {
  if (date !== todayKey()) return "10:00";
  const now = zonedParts(new Date());
  let hour = now.hour;
  let minute = now.minute + 1;
  if (minute >= 60) {
    minute = 0;
    hour += 1;
  }
  if (hour > 23) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

type MeetingDraft = {
  title: string;
  description: string;
  participants: string[];
  date: string;
  startTime: string;
  videoOn: boolean;
  micOn: boolean;
};

function seedDraft(defaultDate: string): MeetingDraft {
  const saved = typeof window === "undefined" ? null : readDraft();
  const date = saved?.date && saved.date >= todayKey() ? saved.date : defaultDate;
  return {
    title: saved?.title ?? "",
    description: saved?.description ?? "",
    participants: saved && saved.participants.length ? saved.participants : [""],
    date,
    startTime: saved?.startTime && isUpcoming(date, saved.startTime) ? saved.startTime : nextOpenTime(date),
    videoOn: saved ? saved.videoOn : true,
    micOn: saved ? saved.micOn : true,
  };
}

function readDraft(): MeetingDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MeetingDraft>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      description: typeof parsed.description === "string" ? parsed.description : "",
      participants: Array.isArray(parsed.participants) ? parsed.participants.filter((item) => typeof item === "string").slice(0, 7) : [""],
      date: typeof parsed.date === "string" ? parsed.date : "",
      startTime: typeof parsed.startTime === "string" ? parsed.startTime : "",
      videoOn: parsed.videoOn !== false,
      micOn: parsed.micOn !== false,
    };
  } catch {
    return null;
  }
}

function writeDraft(draft: MeetingDraft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* the form still keeps what was typed */
  }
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
function Eye() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="2.5" /></svg>;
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
