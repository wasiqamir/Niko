import "server-only";

import { prisma } from "@/lib/prisma";
import { closeDueRooms } from "@/lib/rooms";
import { formatSpan, zonedParts } from "@/lib/time";
import type { DashMeeting, DashProfile, DashStats } from "@/lib/dashboard-types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SHORT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function getDashboardBundle(userId: string) {
  void closeDueRooms().catch(() => undefined);
  const [user, rooms] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true, accountType: true, createdAt: true, emailVerifiedAt: true },
    }),
    prisma.room.findMany({
      where: { seats: { some: { userId } } },
      include: {
        seats: { include: { user: { select: { id: true } } } },
        attendance: { select: { userId: true, joinedAt: true, leftAt: true } },
      },
      orderBy: { startAt: "asc" },
    }),
  ]);

  const now = new Date();
  const today = dateKey(now);
  const tomorrow = dateKey(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  const upcoming: DashMeeting[] = [];
  const past: DashMeeting[] = [];
  const people = new Set<string>();
  let spentMs = 0;
  let weekCount = 0;

  for (const room of rooms) {
    for (const seat of room.seats) {
      if (seat.user.id !== userId) people.add(seat.user.id);
    }
    const ended = room.status !== "UPCOMING" || room.endAt.getTime() <= now.getTime();
    const started = room.attendance.length > 0;
    const card = toCard(room, today, tomorrow, now, started, ended);
    if (!started && !ended) upcoming.push(card);
    else past.unshift(card);
    for (const visit of room.attendance) {
      if (visit.userId !== userId) continue;
      const end = visit.leftAt ?? (room.endAt.getTime() < now.getTime() ? room.endAt : now);
      const span = end.getTime() - visit.joinedAt.getTime();
      if (span > 0) spentMs += span;
    }
    if (now.getTime() - room.startAt.getTime() < 7 * 24 * 60 * 60 * 1000 && room.startAt.getTime() <= now.getTime()) {
      weekCount += 1;
    }
  }

  const joined = zonedParts(user.createdAt);
  const profile: DashProfile = {
    name: user.name,
    email: user.email,
    accountType: user.accountType === "HOST" ? "Host" : "Participant",
    joined: `${joined.day} ${MONTHS[joined.month - 1] ?? ""} ${joined.year}`,
    verified: Boolean(user.emailVerifiedAt),
  };
  const minutes = Math.round(spentMs / 60000);
  const stats: DashStats = {
    meetings: String(rooms.length),
    people: String(people.size),
    time: minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
    rate: "—",
  };

  return {
    profile,
    upcoming,
    past,
    meetings: [...upcoming, ...past],
    stats,
    next: upcoming[0] ?? null,
    weekCount,
  };
}

function toCard(
  room: { code: string; title: string; startAt: Date; endAt: Date },
  today: string,
  tomorrow: string,
  now: Date,
  started: boolean,
  ended: boolean,
): DashMeeting {
  const parts = zonedParts(room.startAt);
  const key = dateKey(room.startAt);
  const live = room.startAt.getTime() <= now.getTime() && room.endAt.getTime() > now.getTime();
  const badge = live ? "Now" : key === today ? "Today" : key === tomorrow ? "Tomorrow" : WEEKDAYS[parts.weekday] ?? "";
  return {
    code: room.code,
    title: room.title,
    month: SHORT_MONTHS[parts.month - 1] ?? "",
    day: String(parts.day),
    time: `${formatSpan(room.startAt, room.endAt)} (PKT)`,
    badge,
    action: room.endAt.getTime() > now.getTime() ? "Join" : "View",
    startAt: room.startAt.toISOString(),
    dayKey: key,
    canDelete: !ended,
    outcome: ended ? (started ? "completed" : "missed") : "open",
  };
}

function dateKey(date: Date) {
  const parts = zonedParts(date);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}
