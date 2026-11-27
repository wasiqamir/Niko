import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.LIVEKIT_API_SECRET;
  if (!value) throw new Error("LIVEKIT_API_SECRET is missing.");
  return value;
}

export function signRoomToken(userId: string, roomId: string) {
  const body = Buffer.from(JSON.stringify({ userId, roomId, exp: Date.now() + 2 * 60 * 60 * 1000 })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readRoomToken(token: string) {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as { userId: string; roomId: string; exp: number };
  if (!payload.userId || !payload.roomId || payload.exp < Date.now()) return null;
  return payload;
}
