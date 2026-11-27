import { connection } from "next/server";
import { getOptionalUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRate } from "@/lib/rate-limit";
import { CHAT_LIMIT } from "@/lib/rooms";
import { formatMinuteClock } from "@/lib/time";

async function seatedRoom(code: string, userId: string) {
  return prisma.room.findFirst({
    where: {
      code,
      status: "UPCOMING",
      endAt: { gt: new Date() },
      seats: { some: { userId } },
    },
    select: { id: true },
  });
}

function toMessage(row: { id: string; body: string; createdAt: Date; userId: string; user: { name: string } }) {
  return {
    id: row.id,
    body: row.body,
    at: formatMinuteClock(row.createdAt),
    userId: row.userId,
    name: row.user.name,
  };
}

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getOptionalUser();
  if (!user) return Response.json({ error: "Sign in to use chat." }, { status: 401 });
  const { code } = await context.params;
  const room = await seatedRoom(code, user.id);
  if (!room) return Response.json({ error: "This meeting is not open." }, { status: 403 });
  const rows = await prisma.chatMessage.findMany({
    where: { roomId: room.id },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: { user: { select: { name: true } } },
  });
  return Response.json({ messages: rows.map(toMessage) });
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getOptionalUser();
  if (!user) return Response.json({ error: "Sign in to use chat." }, { status: 401 });
  const { code } = await context.params;
  const room = await seatedRoom(code, user.id);
  if (!room) return Response.json({ error: "This meeting is not open." }, { status: 403 });
  const body = ((await request.json()) as { body?: string }).body?.trim() ?? "";
  if (!body || body.length > CHAT_LIMIT) return Response.json({ error: "Write a shorter note." }, { status: 400 });
  if (!(await allowRate(`chat:${user.id}`, 8, 10_000))) {
    return Response.json({ error: "Wait a moment before sending again." }, { status: 429 });
  }
  const row = await prisma.chatMessage.create({
    data: { roomId: room.id, userId: user.id, body },
    include: { user: { select: { name: true } } },
  });
  return Response.json(toMessage(row));
}
