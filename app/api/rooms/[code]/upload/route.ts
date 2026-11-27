import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { cloudinaryReady, uploadSignature } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { allowRate } from "@/lib/rate-limit";

export async function POST(_request: Request, context: { params: Promise<{ code: string }> }) {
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
  if (!cloudinaryReady()) return Response.json({ error: "Add the Cloudinary keys, then restart the app." }, { status: 503 });
  return Response.json(uploadSignature());
}
