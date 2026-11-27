"use client";

import { useDashDark } from "@/components/app-shell";
import { DashHero } from "@/components/dash-hero";

const TOPICS = [
  {
    title: "Start a meeting",
    body: "Open Create Meeting, name the room, and pick an upcoming time in Pakistan time. A host room lasts 15 minutes and holds up to 8 people, including you.",
  },
  {
    title: "Join on time",
    body: "Join opens when the meeting starts. If you press Join earlier, Niko shows how many hours and minutes are left. The room itself does not open early.",
  },
  {
    title: "Guests",
    body: "Send the room link. A guest enters their name and joins. A Niko account is not required for a guest.",
  },
  {
    title: "Camera, mic, and screen",
    body: "Niko asks once, in the meeting, before the camera or microphone turns on. The browser may still ask the first time. Sharing a whole screen stays on the stage without copying itself forever.",
  },
  {
    title: "Host controls",
    body: "The host is marked in the room. The host can mute, unmute, or remove anyone else. Chat is available to people who are signed in and seated.",
  },
  {
    title: "Recordings",
    body: "Recordings are part of Pro. The dashboard keeps the place for them and will open playback when Pro is on the account.",
  },
];

export function HelpScreen({ name }: { name: string }) {
  const dark = useDashDark();
  const card = dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1c1733]";
  const muted = dark ? "text-[#c8c2de]" : "text-[#8a84a8]";
  return (
          <main className="space-y-4 px-4 pb-8 sm:px-6">
            <DashHero name={name} />
            <section className="grid gap-3 md:grid-cols-2">
              {TOPICS.map((topic) => (
                <article key={topic.title} className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                  <h2 className="text-[15px] font-extrabold">{topic.title}</h2>
                  <p className={`mt-2 text-[13.5px] leading-6 ${muted}`}>{topic.body}</p>
                </article>
              ))}
            </section>
            <section className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
              <h2 className="text-[15px] font-extrabold">Contact Niko</h2>
              <p className={`mt-2 max-w-xl text-[13.5px] leading-6 ${muted}`}>
                For account help, a meeting that will not open, or a question about Pro, write to Niko at nikocalendarapp@gmail.com. Include the meeting name and the time you saw the problem.
              </p>
            </section>
          </main>
  );
}
