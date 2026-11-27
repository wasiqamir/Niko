import "server-only";

import { redisPublisher } from "@/lib/redis";

const memory = new Map<string, { count: number; reset: number }>();

export async function allowRate(key: string, limit: number, windowMs: number) {
  const client = redisPublisher();
  if (client) {
    const bucket = `rl:${key}:${Math.floor(Date.now() / windowMs)}`;
    const count = await client.incr(bucket);
    if (count === 1) await client.pexpire(bucket, windowMs + 1000);
    return count <= limit;
  }

  const now = Date.now();
  const current = memory.get(key);
  if (!current || current.reset <= now) {
    memory.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}
