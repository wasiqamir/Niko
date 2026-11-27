"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";

export function MeetingJoin({
  code,
  startAt,
  action,
  className,
  children,
}: {
  code: string;
  startAt: string;
  action: "Join" | "View";
  className: string;
  children: ReactNode;
}) {
  const [note, setNote] = useState<{ text: string; top: number; left: number } | null>(null);

  return (
    <>
      <Link
        href={`/room/${code}`}
        className={className}
        onClick={(event) => {
          const start = Date.parse(startAt);
          if (action !== "Join" || start <= Date.now()) return;
          event.preventDefault();
          const rect = event.currentTarget.getBoundingClientRect();
          setNote({
            text: timeLeftLabel(start - Date.now()),
            top: rect.bottom + 8,
            left: Math.min(window.innerWidth - 196, Math.max(12, rect.right - 184)),
          });
        }}
      >
        {children}
      </Link>
      {note ? (
        <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Close time left" onClick={() => setNote(null)}>
          <span className="absolute w-44 rounded-2xl bg-[#1c1733] px-3 py-2 text-left shadow-xl" style={{ top: note.top, left: note.left }}>
            <span className="block text-[12px] font-bold text-white">Time left</span>
            <span className="mt-0.5 block text-[12px] font-medium text-white/80">{note.text}</span>
          </span>
        </button>
      ) : null}
    </>
  );
}

function timeLeftLabel(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} minute${mins === 1 ? "" : "s"}`;
  if (mins === 0) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${hours} hour${hours === 1 ? "" : "s"} ${mins} minute${mins === 1 ? "" : "s"}`;
}
