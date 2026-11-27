"use client";

import { useState } from "react";
import { deleteUpcomingMeeting } from "@/app/actions/rooms";
import { useDashDark } from "@/components/app-shell";
import { DashHero } from "@/components/dash-hero";
import { MeetingJoin } from "@/components/meeting-join";
import type { DashMeeting } from "@/lib/dashboard-types";

export function MyMeetingsScreen({
  name,
  meetings,
  origin,
}: {
  name: string;
  meetings: DashMeeting[];
  origin: string;
}) {
  const dark = useDashDark();
  const [hidden, setHidden] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const shown = meetings.filter((meeting) => !hidden.includes(meeting.code) && (!day || meeting.dayKey === day));
  const card = dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1c1733]";
  const muted = dark ? "text-[#c8c2de]" : "text-[#8a84a8]";
  const row = dark ? "border-[#3a3260] bg-[#1b1633]" : "border-[#efeaf8] bg-[#fcfbff]";
  const chip = dark ? "bg-[#2c2548] text-[#f6f3ff]" : "bg-[#f4efff] text-[#1c1733]";
  return (
          <main className="space-y-4 px-4 pb-8 sm:px-6">
            <DashHero name={name} />
            <section className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-[15px] font-extrabold">All meetings</h2>
                  <p className={`mt-1 text-[13px] ${muted}`}>Upcoming meetings can be deleted. Finished ones are marked Missed or Completed.</p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-start">
                  <input
                    type="date"
                    aria-label="Meeting date"
                    value={day}
                    onChange={(event) => setDay(event.target.value)}
                    className={`h-9 rounded-full border px-3 text-[12.5px] font-semibold outline-none focus-visible:border-[#6d4dff]! focus-visible:shadow-none! ${dark ? "border-[#3a3260] bg-[#1b1633] text-[#f6f3ff] [color-scheme:dark]" : "border-[#ece7f5] bg-white text-[#1c1733]"}`}
                  />
                  <button type="button" onClick={() => setDay("")} className={`h-9 rounded-full px-3 text-[12.5px] font-bold ${day ? "bg-[#efe8ff] text-[#6d4dff]" : "bg-[#6d4dff] text-white"}`}>
                    Show all
                  </button>
                </div>
              </div>
              <ul className="mt-4 grid gap-3">
                {shown.length === 0 ? <li className={`py-6 text-[13px] ${muted}`}>{day ? "No meetings on that day." : "No meetings yet."}</li> : null}
                {shown.map((meeting) => (
                  <li key={meeting.code} className={`rounded-2xl border p-4 ${row}`}>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-center leading-none ${chip}`}>
                        <span className={`text-[10px] font-bold tracking-wide ${muted}`}>{meeting.month}</span>
                        <span className="mt-1 text-[16px] font-extrabold">{meeting.day}</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="min-w-0 text-[15px] font-extrabold leading-5">{meeting.title}</h3>
                          {meeting.badge ? <span className="shrink-0 rounded-full bg-[#efe8ff] px-2 py-0.5 text-[11px] font-bold text-[#6d4dff]">{meeting.badge}</span> : null}
                        </div>
                        <p className={`mt-1.5 text-[13px] leading-5 ${muted}`}>{meeting.time}</p>
                        <MeetingLink url={`${origin}/room/${meeting.code}`} />
                      </div>
                      <div className="flex w-full shrink-0 items-center gap-2 sm:w-28 sm:flex-col">
                        {meeting.outcome === "open" && meeting.action === "Join" ? (
                          <MeetingJoin code={meeting.code} startAt={meeting.startAt} action="Join" className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#6d4dff] px-4 text-[12.5px] font-bold text-white sm:w-full sm:flex-none">
                            Join
                          </MeetingJoin>
                        ) : null}
                        {meeting.outcome === "missed" ? <span className="inline-flex h-9 w-full flex-1 items-center justify-center rounded-full bg-[#fff1f3] px-4 text-[12.5px] font-bold text-[#c2415b] sm:flex-none">Missed</span> : null}
                        {meeting.outcome === "completed" ? <span className="inline-flex h-9 w-full flex-1 items-center justify-center rounded-full bg-[#e9fbf3] px-4 text-[12.5px] font-bold text-[#1f9d62] sm:flex-none">Completed</span> : null}
                        {meeting.canDelete ? <DeleteMeeting code={meeting.code} onDone={() => setHidden((current) => current.includes(meeting.code) ? current : [...current, meeting.code])} /> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </main>
  );
}

function MeetingLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-2 flex max-w-full items-center gap-2">
      <span className="min-w-0 truncate text-[12.5px] font-semibold text-[#6d4dff]">{url}</span>
      <button
        type="button"
        className="h-7 shrink-0 rounded-full bg-[#f3eeff] px-2.5 text-[11px] font-bold text-[#6d4dff]"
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

function DeleteMeeting({ code, onDone }: { code: string; onDone: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  return (
    <span className="flex w-full flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError("");
          void deleteUpcomingMeeting(code).then((result) => {
            if (result && "error" in result && result.error) {
              setError(result.error);
              setPending(false);
              return;
            }
            onDone();
          });
        }}
        className="inline-flex h-9 w-full flex-1 items-center justify-center rounded-full border border-[#f3c3ce] px-4 text-[12.5px] font-bold text-[#e23b5a] disabled:opacity-50 sm:flex-none"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error ? <span className="mt-1 text-[11px] font-semibold text-[#e23b5a]">{error}</span> : null}
    </span>
  );
}
