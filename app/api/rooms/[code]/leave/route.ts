import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { markLeft } from "@/lib/rooms";

export async function POST(_request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await prisma.room.findFirst({
    where: { code, seats: { some: { userId: user.id } } },
    select: { id: true },
  });
  if (!room) return Response.json({ error: "You are not in this meeting." }, { status: 403 });
  await markLeft(room.id, user.id);
  return Response.json({ ok: true });
}
