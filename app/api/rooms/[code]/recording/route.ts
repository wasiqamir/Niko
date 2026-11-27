import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordingView, settleRecordings, startRecording, stopRecording } from "@/lib/recordings";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  await settleRecordings();
  const view = await recordingView(code, user.id);
  if ("error" in view) return Response.json({ error: view.error }, { status: view.status });
  return Response.json(view);
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { code } = await context.params;
  const room = await prisma.room.findUnique({ where: { code }, select: { id: true } });
  if (!room) return Response.json({ error: "That meeting is not here." }, { status: 404 });
  const body = (await request.json()) as { action?: string };
  const result = body.action === "stop" ? await stopRecording(room.id, user.id) : await startRecording(room.id, user.id);
  if ("error" in result && result.error) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}
