import "server-only";

import Redis from "ioredis";

export function roomChannel(roomId: string) {
  return `room:${roomId}`;
}

export function redisPublisher() {
  if (!process.env.REDIS_URL) return null;
  const state = globalThis as { nikoRedis?: Redis };
  if (!state.nikoRedis) {
    state.nikoRedis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, lazyConnect: false });
    state.nikoRedis.on("error", (error) => console.error("Redis publisher", error));
  }
  return state.nikoRedis;
}

export async function publishRoom(roomId: string, payload: unknown) {
  const client = redisPublisher();
  if (!client) return false;
  await client.publish(roomChannel(roomId), JSON.stringify(payload));
  return true;
}
