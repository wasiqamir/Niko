import { Suspense } from "react";
import { DashboardScreen, type DashFile, type DashMeeting, type DashRecording, type DashStats } from "@/components/dashboard-screen";
import { getCurrentUser } from "@/lib/auth";
import { appUrl } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { closeDueRooms } from "@/lib/rooms";
import { formatSpan, zonedParts } from "@/lib/time";

export const metadata = {
  title: "Dashboard",
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DashboardPage(props: { searchParams: Promise<{ mailed?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f3fb]" />}>
      <Dashboard searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<{ mailed?: string }> }) {
  const query = await searchParams;
  const user = await getCurrentUser();
  await closeDueRooms();
  const rooms = await prisma.room.findMany({
    where: { seats: { some: { userId: user.id } } },
    include: {
      seats: { include: { user: { select: { id: true, name: true } } } },
      files: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      recording: { select: { status: true, durationMs: true } },
      attendance: { select: { id: true }, take: 1 },
    },
    orderBy: { startAt: "asc" },
  });
  const now = new Date();
  const today = dateKey(now);
  const tomorrow = dateKey(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  const upcoming: DashMeeting[] = [];
  const past: DashMeeting[] = [];
  const people = new Set<string>();
  let minutes = 0;
  let weekCount = 0;
  const files: DashFile[] = [];
  const recordings: DashRecording[] = [];

  for (const room of rooms) {
    for (const seat of room.seats) {
      if (seat.user.id !== user.id) people.add(seat.user.id);
    }
    const card = toCard(room, today, tomorrow, now);
    const ended = room.status !== "UPCOMING" || room.endAt.getTime() <= now.getTime();
    const started = room.attendance.length > 0;
    if (!started && !ended) upcoming.push(card);
    else {
      past.unshift(card);
      if (ended) minutes += Math.round((room.endAt.getTime() - room.startAt.getTime()) / 60000);
    }
    if (now.getTime() - room.startAt.getTime() < 7 * 24 * 60 * 60 * 1000 && room.startAt.getTime() <= now.getTime()) {
      weekCount += 1;
    }
    if (room.recording) {
      recordings.push({
        code: room.code,
        title: room.title,
        length: room.recording.status === "READY" ? lengthLabel(room.recording.durationMs) : "Saving",
        ready: room.recording.status === "READY",
      });
    }
    for (const file of room.files) {
      files.push({
        id: file.id,
        code: room.code,
        name: file.name,
        size: file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        who: file.user.name,
      });
    }
  }

  const stats: DashStats = {
    meetings: String(rooms.length),
    people: String(people.size),
    time: minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
    rate: "—",
  };

  return (
    <DashboardScreen
      name={user.name}
      email={user.email}
      upcoming={upcoming}
      past={past}
      files={files}
      recordings={recordings}
      stats={stats}
      next={upcoming[0] ?? null}
      weekCount={weekCount}
      origin={appUrl()}
      mailed={query.mailed === "1"}
    />
  );
}

function toCard(
  room: { code: string; title: string; startAt: Date; endAt: Date },
  today: string,
  tomorrow: string,
  now: Date,
): DashMeeting {
  const parts = zonedParts(room.startAt);
  const key = dateKey(room.startAt);
  const live = room.startAt.getTime() <= now.getTime() && room.endAt.getTime() > now.getTime();
  const badge = live ? "Now" : key === today ? "Today" : key === tomorrow ? "Tomorrow" : WEEKDAYS[parts.weekday] ?? "";
  return {
    code: room.code,
    title: room.title,
    month: MONTHS[parts.month - 1] ?? "",
    day: String(parts.day),
    time: `${formatSpan(room.startAt, room.endAt)} (PKT)`,
    badge,
    action: room.endAt.getTime() > now.getTime() ? "Join" : "View",
  };
}

function lengthLabel(ms: number | null) {
  const total = Math.max(0, Math.round((ms ?? 0) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function dateKey(date: Date) {
  const parts = zonedParts(date);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}
