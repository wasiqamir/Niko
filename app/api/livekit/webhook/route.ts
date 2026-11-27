import { connection } from "next/server";
import { WebhookReceiver } from "livekit-server-sdk";
import { settleRecordings } from "@/lib/recordings";

export async function POST(request: Request) {
  await connection();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!key || !secret) return Response.json({ error: "LiveKit is not configured." }, { status: 503 });
  const body = await request.text();
  try {
    const event = await new WebhookReceiver(key, secret).receive(body, request.headers.get("authorization") ?? "");
    if (event.event === "egress_ended") await settleRecordings();
  } catch (error) {
    console.error("LiveKit webhook failed", error);
    return Response.json({ error: "Invalid webhook." }, { status: 401 });
  }
  return Response.json({ ok: true });
}
