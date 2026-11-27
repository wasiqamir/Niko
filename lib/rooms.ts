import "server-only";

import { randomBytes } from "node:crypto";
import type { Prisma } from "@/lib/generated/prisma/client";
import { appUrl, sendGuestRoomEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { liveKitMediaUrl } from "@/lib/livekit";
import { hashToken, randomToken } from "@/lib/tokens";
import { publishRoom } from "@/lib/redis";
import { getOpenHours } from "@/lib/schedule";
import { formatMeetingWhen, parseDateKey, zonedDate, zonedParts } from "@/lib/time";

export const MEETING_MS = 40 * 60 * 1000;
export const FILE_LIMIT = 20 * 1024 * 1024;
export const CHAT_LIMIT = 500;

const FILE_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"]);

export function allowedFile(type: string, size: number) {
  return FILE_TYPES.has(type) && size > 0 && size <= FILE_LIMIT;
}

export function meetingWindow(date: string, time: string) {
  if (!parseDateKey(date)) return null;
  const match = time.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  const [year, month, day] = date.split("-").map(Number);
  const start = zonedDate(year, month, day, hour, minute);
  const end = new Date(start.getTime() + MEETING_MS);
  return { start, end };
}

export function spanFitsOpenHours(
  windows: { weekday: number; startHour: number; endHour: number }[],
  start: Date,
  end: Date,
) {
  const startParts = zonedParts(start);
  const endParts = zonedParts(end);
  const startMinutes = startParts.hour * 60 + startParts.minute;
  const crossed =
    startParts.year !== endParts.year || startParts.month !== endParts.month || startParts.day !== endParts.day;
  const endMinutes = crossed ? 24 * 60 + endParts.hour * 60 + endParts.minute : endParts.hour * 60 + endParts.minute;
  return windows.some(
    (window) =>
      window.weekday === startParts.weekday &&
      startMinutes >= window.startHour * 60 &&
      endMinutes <= window.endHour * 60,
  );
}

function code() {
  return randomBytes(6).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toLowerCase();
}

async function lockPeople(tx: Prisma.TransactionClient, ids: string[]) {
  for (const id of [...new Set(ids)].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
  }
}

async function someoneOverlaps(
  tx: Prisma.TransactionClient,
  userIds: string[],
  start: Date,
  end: Date,
  roomWhere: Prisma.RoomWhereInput = {},
) {
  const [room, meeting, link, team] = await Promise.all([
    tx.room.findFirst({
      where: {
        status: "UPCOMING",
        startAt: { lt: end },
        endAt: { gt: start },
        seats: { some: { userId: { in: userIds } } },
        ...roomWhere,
      },
      select: { id: true },
    }),
    tx.meeting.findFirst({
      where: {
        status: "SCHEDULED",
        startAt: { lt: end },
        endAt: { gt: start },
        OR: [{ hostId: { in: userIds } }, { participantId: { in: userIds } }],
      },
      select: { id: true },
    }),
    tx.meetingLink.findFirst({
      where: {
        status: "SCHEDULED",
        startAt: { lt: end },
        endAt: { gt: start },
        OR: [{ hostId: { in: userIds } }, { guests: { some: { participantId: { in: userIds } } } }],
      },
      select: { id: true },
    }),
    tx.teamMeeting.findFirst({
      where: {
        status: "SCHEDULED",
        startAt: { lt: end },
        endAt: { gt: start },
        team: {
          OR: [{ ownerId: { in: userIds } }, { members: { some: { userId: { in: userIds } } } }],
        },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(room || meeting || link || team);
}

export async function createIndividualRoom(input: { guestId: string; hostEmail: string; date: string; time: string }) {
  const window = meetingWindow(input.date, input.time);
  if (!window) return { error: "Choose a day and a start time." };
  if (window.start.getTime() < Date.now() - 60_000) return { error: "Choose an upcoming time. Past times can't be scheduled." };

  const host = await prisma.user.findUnique({ where: { email: input.hostEmail.trim().toLowerCase() } });
  if (!host?.emailVerifiedAt) return { error: "That host does not have a confirmed Niko account." };
  if (host.id === input.guestId) return { error: "Book a different person as the host." };

  const hours = await getOpenHours(host.id);
  if (!spanFitsOpenHours(hours, window.start, window.end)) {
    return { error: "That 40-minute meeting does not sit inside the host’s open hours." };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      await lockPeople(tx, [host.id, input.guestId]);
      if (await someoneOverlaps(tx, [host.id, input.guestId], window.start, window.end)) {
        return { error: "One of you already has a meeting at that time." };
      }
      const guest = await tx.user.findUnique({ where: { id: input.guestId }, select: { name: true } });
      const room = await tx.room.create({
        data: {
          code: code(),
          kind: "INDIVIDUAL",
          hostId: host.id,
          title: `Meeting with ${guest?.name ?? "a guest"}`,
          startAt: window.start,
          endAt: window.end,
          capacity: 2,
          seats: { create: [{ userId: host.id }, { userId: input.guestId }] },
        },
        select: { code: true },
      });
      return { code: room.code };
    });
  } catch (error) {
    console.error(error);
    return { error: "We couldn't save that meeting. Try again." };
  }
}

export async function createInstantRoom(hostId: string) {
  const start = new Date();
  const end = new Date(start.getTime() + MEETING_MS);
  const host = await prisma.user.findUnique({ where: { id: hostId }, select: { id: true } });
  if (!host) return { error: "We couldn't start that meeting. Try again." };

  try {
    return await prisma.$transaction(async (tx) => {
      await lockPeople(tx, [hostId]);
      // A joined meeting is already under Past on the dashboard, so it must not block a new instant room.
      if (await someoneOverlaps(tx, [hostId], start, end, { attendance: { none: {} } })) {
        return { error: "You already have a meeting at this time." };
      }
      const room = await tx.room.create({
        data: {
          code: code(),
          kind: "HOST",
          hostId,
          title: "Instant meeting",
          startAt: start,
          endAt: end,
          capacity: 8,
          seats: { create: [{ userId: hostId }] },
        },
        select: { code: true },
      });
      return { code: room.code };
    });
  } catch (error) {
    console.error(error);
    return { error: "We couldn't start that meeting. Try again." };
  }
}

export async function createHostRoom(input: {
  hostId: string;
  title: string;
  date: string;
  time: string;
  guestEmails: string[];
  startVideo?: boolean;
  startMic?: boolean;
}) {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 80) return { error: "Give the meeting a name." };
  const emails = [
    ...new Set(
      input.guestEmails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
    ),
  ];
  if (emails.length > 7) return { error: "A room holds 8 people, including you." };
  const window = meetingWindow(input.date, input.time);
  if (!window) return { error: "Choose a day and a start time." };
  if (window.start.getTime() < Date.now() - 60_000) return { error: "Choose an upcoming time. Past times can't be scheduled." };

  const host = await prisma.user.findUnique({ where: { id: input.hostId }, select: { name: true, email: true } });
  if (!host) return { error: "We couldn't save that meeting. Try again." };
  if (emails.includes(host.email)) return { error: "You're already in this meeting." };

  const accounts = emails.length
    ? await prisma.user.findMany({
        where: { email: { in: emails } },
        select: { id: true, name: true, email: true, emailVerifiedAt: true },
      })
    : [];
  const members = accounts.filter((account) => account.emailVerifiedAt);
  const memberEmails = new Set(members.map((account) => account.email));
  const visitors = emails.filter((email) => !memberEmails.has(email));
  if (members.length + visitors.length > 7) return { error: "A room holds 8 people, including you." };

  const people = [input.hostId, ...members.map((member) => member.id)];
  const passes = visitors.map((email) => ({ email, token: randomToken() }));

  try {
    const room = await prisma.$transaction(async (tx) => {
      await lockPeople(tx, people);
      if (await someoneOverlaps(tx, people, window.start, window.end)) {
        return { error: "One of these people already has a meeting at that time." };
      }
      const created = await tx.room.create({
        data: {
          code: code(),
          kind: "HOST",
          hostId: input.hostId,
          title,
          startAt: window.start,
          endAt: window.end,
          capacity: 8,
          startVideo: input.startVideo !== false,
          startMic: input.startMic !== false,
          seats: { create: people.map((userId) => ({ userId })) },
          guests: {
            create: passes.map((pass) => ({ email: pass.email, tokenHash: hashToken(pass.token) })),
          },
        },
        select: { code: true },
      });
      return { code: created.code };
    });
    if ("error" in room) return room;

    const when = formatMeetingWhen(window.start, window.end);
    const roomUrl = `${appUrl()}/room/${room.code}`;
    for (const member of members) {
      try {
        await sendGuestRoomEmail({
          to: member.email,
          name: member.name,
          hostName: host.name,
          title,
          when,
          joinUrl: `${roomUrl}?guest=1`,
          hasAccount: true,
        });
      } catch (error) {
        console.error("Guest room email failed", error);
      }
    }
    for (const pass of passes) {
      const name = pass.email.split("@")[0]?.replace(/[._-]+/g, " ") || "there";
      try {
        await sendGuestRoomEmail({
          to: pass.email,
          name,
          hostName: host.name,
          title,
          when,
          joinUrl: `${appUrl()}/g/${pass.token}`,
        });
      } catch (error) {
        console.error("Guest room email failed", error);
      }
    }
    return room;
  } catch (error) {
    console.error(error);
    return { error: "We couldn't save that meeting. Try again." };
  }
}

export async function takeSeat(roomId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    await lockPeople(tx, [userId]);
    const room = await tx.room.findUnique({
      where: { id: roomId },
      include: { seats: { select: { userId: true } } },
    });
    if (!room || room.status !== "UPCOMING" || room.endAt.getTime() <= Date.now()) {
      return { error: "This meeting is closed." };
    }
    if (room.seats.some((seat) => seat.userId === userId)) return { ok: true };
    if (room.kind !== "HOST") return { error: "This meeting already has its two people." };
    const visitors = await tx.roomGuest.count({ where: { roomId } });
    if (room.seats.length + visitors >= room.capacity) return { error: "This room is full." };
    if (await someoneOverlaps(tx, [userId], room.startAt, room.endAt)) {
      return { error: "You already have a meeting at that time." };
    }
    await tx.seat.create({ data: { roomId, userId } });
    return { ok: true };
  });
}

export async function markJoined(roomId: string, userId: string) {
  const open = await prisma.attendance.findFirst({
    where: { roomId, userId, leftAt: null },
    select: { id: true },
  });
  if (open) return;
  await prisma.attendance.create({ data: { roomId, userId, joinedAt: new Date() } });
}

export async function markLeft(roomId: string, userId: string) {
  await prisma.attendance.updateMany({
    where: { roomId, userId, leftAt: null },
    data: { leftAt: new Date() },
  });
}

export async function deleteUpcomingRoom(userId: string, code: string) {
  const room = await prisma.room.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      hostId: true,
      status: true,
      endAt: true,
      seats: { where: { userId }, select: { id: true } },
      attendance: { select: { id: true }, take: 1 },
    },
  });
  if (!room || room.seats.length === 0) return { error: "That meeting is not on your list." };
  const stillUpcoming = room.status === "UPCOMING" && room.endAt.getTime() > Date.now() && room.attendance.length === 0;
  if (!stillUpcoming) return { error: "That meeting can no longer be deleted." };
  if (room.hostId === userId) {
    await prisma.room.delete({ where: { id: room.id } });
    await closeLiveKit(room.code);
    return { ok: true as const };
  }
  await prisma.seat.delete({ where: { id: room.seats[0].id } });
  return { ok: true as const };
}

export async function closeDueRooms(now = new Date()) {
  const due = await prisma.room.findMany({
    where: { status: "UPCOMING", endAt: { lte: now } },
    select: { id: true, code: true },
  });
  const { endRoomRecording, settleRecordings } = await import("@/lib/recordings");
  for (const room of due) {
    await endRoomRecording(room.id);
    await closeLiveKit(room.code);
    await prisma.$transaction([
      prisma.room.update({ where: { id: room.id }, data: { status: "PAST" } }),
      prisma.attendance.updateMany({ where: { roomId: room.id, leftAt: null }, data: { leftAt: now } }),
    ]);
    await publishRoom(room.id, { type: "notice", body: "This meeting has ended." }).catch((error) => console.error(error));
  }
  await settleRecordings();
}

async function closeLiveKit(code: string) {
  const url = liveKitMediaUrl();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return;
  try {
    const { RoomServiceClient } = await import("livekit-server-sdk");
    const host = url.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
    const client = new RoomServiceClient(host, key, secret);
    await client.deleteRoom(code);
  } catch (error) {
    const missing = typeof error === "object" && error !== null && "status" in error && error.status === 404;
    if (!missing) console.error("LiveKit room close failed", error);
  }
}

export function startRoomLoop() {
  const state = globalThis as { nikoRoomLoop?: boolean };
  if (state.nikoRoomLoop) return;
  state.nikoRoomLoop = true;
  const tick = () => {
    void closeDueRooms().catch((error) => console.error("Meeting close check failed", error));
    void import("@/lib/reminders")
      .then(({ sendDueReminders }) => sendDueReminders())
      .catch((error) => console.error("Meeting reminder check failed", error));
  };
  tick();
  if (!process.env.VERCEL) setInterval(tick, 15_000);
}
