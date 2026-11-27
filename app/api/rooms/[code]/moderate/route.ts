import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { liveKitMediaUrl } from "@/lib/livekit";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await prisma.room.findFirst({
    where: { code, hostId: user.id, status: "UPCOMING" },
    select: { id: true },
  });
  if (!room) return Response.json({ error: "Only the host can do that." }, { status: 403 });

  const body = (await request.json()) as { action?: string; identity?: string };
  const identity = body.identity?.trim() ?? "";
  const action = body.action;
  if (!identity || identity === user.id) return Response.json({ error: "Choose someone else in the room." }, { status: 400 });
  if (action !== "mute" && action !== "unmute" && action !== "kick") {
    return Response.json({ error: "That action is not available." }, { status: 400 });
  }

  const url = liveKitMediaUrl();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return Response.json({ error: "The meeting service is not ready." }, { status: 503 });

  const { RoomServiceClient, TrackSource } = await import("livekit-server-sdk");
  const host = url.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
  const client = new RoomServiceClient(host, key, secret);
  if (action === "kick") {
    await client.removeParticipant(code, identity);
    return Response.json({ ok: true });
  }

  const people = await client.listParticipants(code);
  const person = people.find((item) => item.identity === identity);
  const audio = person?.tracks?.find((track) => track.source === TrackSource.MICROPHONE);
  if (!audio) return Response.json({ error: "That person has no microphone in the room yet." }, { status: 400 });
  await client.mutePublishedTrack(code, identity, audio.sid, action === "mute");
  return Response.json({ ok: true });
}
