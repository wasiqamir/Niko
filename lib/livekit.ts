import "server-only";

export function liveKitMediaUrl() {
  const url = process.env.LIVEKIT_URL?.trim();
  return url || null;
}

export async function participantToken(roomCode: string, identity: string, name: string) {
  const url = liveKitMediaUrl();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return null;
  const { AccessToken } = await import("livekit-server-sdk");
  const token = new AccessToken(key, secret, { identity, name, ttl: "45m" });
  token.addGrant({ room: roomCode, roomJoin: true, canPublish: true, canSubscribe: true, canUpdateOwnMetadata: true });
  return { url, token: await token.toJwt() };
}
