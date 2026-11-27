import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowedFile } from "@/lib/rooms";
import { publishRoom } from "@/lib/redis";
import { allowRate } from "@/lib/rate-limit";

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await prisma.room.findFirst({
    where: { code, status: "UPCOMING", endAt: { gt: new Date() }, seats: { some: { userId: user.id } } },
    select: { id: true },
  });
  if (!room) return Response.json({ error: "This meeting is closed." }, { status: 403 });
  if (!(await allowRate(`upload:${user.id}`, 8, 10 * 60 * 1000))) {
    return Response.json({ error: "Too many uploads. Wait a few minutes." }, { status: 429 });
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
