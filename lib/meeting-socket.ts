import { WebSocketServer, type WebSocket } from "ws";
import Redis from "ioredis";
import { prisma } from "@/lib/prisma";
import { CHAT_LIMIT } from "@/lib/rooms";
import { readRoomToken } from "@/lib/room-token";
import { publishRoom } from "@/lib/redis";
import { allowRate } from "@/lib/rate-limit";

type Socket = WebSocket & { roomId?: string; userId?: string };

const sockets = new Map<string, Set<Socket>>();

export function startMeetingSocket() {
  const state = globalThis as { nikoSocket?: boolean };
  if (state.nikoSocket || !process.env.REDIS_URL || process.env.VERCEL) return;
  state.nikoSocket = true;

  const server = new WebSocketServer({ port: 3001 });
  const subscriber = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 });
  subscriber.on("error", (error) => console.error("Redis subscriber", error));
  subscriber.psubscribe("room:*");
  subscriber.on("pmessage", (_pattern, channel, message) => {
    const roomId = channel.slice("room:".length);
    for (const socket of sockets.get(roomId) ?? []) {
      if (socket.readyState === socket.OPEN) socket.send(message);
    }
  });

  server.on("connection", async (socket: Socket, request) => {
    const token = new URL(request.url ?? "", "http://127.0.0.1").searchParams.get("token") ?? "";
    let payload: { userId: string; roomId: string } | null = null;
    try {
      payload = readRoomToken(token);
    } catch {
      payload = null;
    }
    if (!payload) {
      socket.close();
      return;
    }
    const seat = await prisma.seat.findUnique({
      where: { roomId_userId: { roomId: payload.roomId, userId: payload.userId } },
      include: { user: { select: { name: true } }, room: { select: { status: true, endAt: true } } },
    });
    if (!seat || seat.room.status !== "UPCOMING" || seat.room.endAt.getTime() <= Date.now()) {
      socket.close();
      return;
    }
    const history = await prisma.chatMessage.findMany({
      where: { roomId: payload.roomId },
      orderBy: { createdAt: "asc" },
      take: 200,
      include: { user: { select: { id: true, name: true } } },
    });
    socket.send(
      JSON.stringify({
        type: "history",
        messages: history.map((row) => ({
          type: "chat",
          id: row.id,
          body: row.body,
          at: row.createdAt.toISOString(),
          userId: row.user.id,
          name: row.user.name,
        })),
      }),
    );
    socket.roomId = payload.roomId;
    socket.userId = payload.userId;
    const group = sockets.get(payload.roomId) ?? new Set<Socket>();
    group.add(socket);
    sockets.set(payload.roomId, group);

    socket.on("message", (raw) => {
      void onMessage(socket, seat.user.name, raw.toString()).catch((error) => console.error(error));
    });
    socket.on("close", () => {
      group.delete(socket);
    });
  });

  server.on("error", (error) => console.error("Meeting socket failed", error));
}

async function onMessage(socket: Socket, name: string, raw: string) {
  if (!socket.roomId || !socket.userId) return;
  let parsed: { type?: string; body?: string };
  try {
    parsed = JSON.parse(raw) as { type?: string; body?: string };
  } catch {
    return;
  }
  if (parsed.type !== "chat") return;
  const body = parsed.body?.trim() ?? "";
  if (!body || body.length > CHAT_LIMIT) return;
  if (!(await allowRate(`chat:${socket.userId}`, 8, 10_000))) {
    socket.send(JSON.stringify({ type: "error", body: "Wait a moment before sending again." }));
    return;
  }
  const id = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const message = {
    type: "chat",
    id,
    body,
    at: new Date().toISOString(),
    userId: socket.userId,
    name,
  };
  const published = await publishRoom(socket.roomId, message).catch((error) => {
    console.error(error);
    return false;
  });
  if (!published) {
    socket.send(JSON.stringify({ type: "error", body: "Chat is not connected yet. Add REDIS_URL and restart." }));
    return;
  }
  const roomId = socket.roomId;
  const userId = socket.userId;
  void prisma.chatMessage
    .create({ data: { id, roomId, userId, body } })
    .catch((error) => console.error("Chat save failed", error));
}
