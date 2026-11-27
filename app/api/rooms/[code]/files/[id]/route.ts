import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { signedFileUrl } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, context: { params: Promise<{ code: string; id: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code, id } = await context.params;
  const room = await prisma.room.findFirst({
    where: { code, seats: { some: { userId: user.id } } },
    select: { id: true },
  });
  if (!room) return Response.json({ error: "You are not in this meeting." }, { status: 403 });
  const file = await prisma.meetingFile.findFirst({ where: { id, roomId: room.id } });
  if (!file) return Response.json({ error: "That file is gone." }, { status: 404 });
  return Response.json({
    url: signedFileUrl(file.cloudinaryId, file.resourceType),
    contentType: file.contentType,
    name: file.name,
  });
}
