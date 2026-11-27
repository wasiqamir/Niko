import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowedFile } from "@/lib/rooms";
import { uploadSignature, signedFileUrl } from "@/lib/cloudinary";
import { publishRoom } from "@/lib/redis";
import { markLeft } from "@/lib/rooms";

async function member(code: string, userId: string) {
  return prisma.room.findFirst({
    where: { code, seats: { some: { userId } } },
    select: { id: true, status: true, endAt: true },
  });
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await member(code, user.id);
  if (!room) return Response.json({ error: "You are not in this meeting." }, { status: 403 });
  if (room.status !== "UPCOMING" || room.endAt.getTime() <= Date.now()) {
    return Response.json({ error: "This meeting has ended." }, { status: 403 });
  }

  const url = new URL(request.url);
  if (url.pathname.endsWith("/leave")) {
    await markLeft(room.id, user.id);
    return Response.json({ ok: true });
  }
  if (url.pathname.endsWith("/upload")) {
    return Response.json(uploadSignature());
  }

  const body = (await request.json()) as {
    name?: string;
    size?: number;
    contentType?: string;
    cloudinaryId?: string;
    resourceType?: string;
  };
  if (!body.name || !body.cloudinaryId || !body.resourceType || !allowedFile(body.contentType ?? "", body.size ?? 0)) {
    return Response.json({ error: "That file is not allowed. Use a PDF or an image under 20 MB." }, { status: 400 });
  }
  const file = await prisma.meetingFile.create({
    data: {
      roomId: room.id,
      userId: user.id,
      name: body.name.slice(0, 180),
      size: body.size ?? 0,
      contentType: body.contentType ?? "",
      cloudinaryId: body.cloudinaryId,
      resourceType: body.resourceType,
    },
  });
  const payload = {
    type: "file",
    id: file.id,
    name: file.name,
    size: file.size,
    contentType: file.contentType,
    userId: user.id,
    userName: user.name,
    at: file.createdAt.toISOString(),
  };
  await publishRoom(room.id, payload).catch((error) => console.error(error));
  return Response.json(payload);
}

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await member(code, user.id);
  if (!room) return Response.json({ error: "You are not in this meeting." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("file");
  if (!id) return Response.json({ error: "Missing file." }, { status: 400 });
  const file = await prisma.meetingFile.findFirst({ where: { id, roomId: room.id } });
  if (!file) return Response.json({ error: "That file is gone." }, { status: 404 });
  return Response.json({ url: signedFileUrl(file.cloudinaryId, file.resourceType), contentType: file.contentType, name: file.name });
}
