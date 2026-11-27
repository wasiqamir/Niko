import "dotenv/config";
import pg from "pg";
import Redis from "ioredis";

const ROOMS = 500;
const FULL = 30;
const DUE = 4;
const PEOPLE = 8;
const EMAIL = (index) => `hold-load-${index}@example.com`;

const report = {
  rooms: 0,
  pairs: 0,
  full: 0,
  seats: 0,
  chatReceived: 0,
  fileSaved: false,
  callGone: 0,
  mediaOffNext: false,
  closedByWorker: 0,
};

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });

function utcStamp(ms) {
  return new Date(ms).toISOString().slice(0, 23).replace("T", " ");
}

async function cleanup() {
  await pool.query(`DELETE FROM "User" WHERE email LIKE 'hold-load-%@example.com'`);
}

function rows(count, build) {
  const values = [];
  const params = [];
  let slot = 1;
  for (let index = 0; index < count; index += 1) {
    const pieces = build(index, () => {
      const current = slot;
      slot += 1;
      return `$${current}`;
    });
    values.push(`(${pieces.placeholders.join(", ")})`);
    params.push(...pieces.params);
  }
  return { values, params };
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Database is not configured.");
  await cleanup();

  const now = Date.now();
  const users = rows(PEOPLE, (index, next) => ({
    placeholders: [next(), next(), next(), next(), next(), next(), "NOW()", "NOW()"],
    params: [`hldu${index}`, `Hold ${index}`, EMAIL(index), "hold-load", "HOST", utcStamp(now)],
  }));
  await pool.query(
    `INSERT INTO "User" (id, name, email, "passwordHash", "accountType", "emailVerifiedAt", "createdAt", "updatedAt")
     VALUES ${users.values.join(", ")}`,
    users.params,
  );

  const rooms = rows(ROOMS, (index, next) => {
    const full = index < FULL;
    const due = index >= ROOMS - DUE;
    const start = utcStamp(now - (due ? 40 * 60 * 1000 : 60 * 1000));
    const end = utcStamp(due ? now - 5_000 : now + 40 * 60 * 1000);
    return {
      placeholders: [next(), next(), next(), next(), next(), next(), next(), next(), next()],
      params: [
        `hldr${String(index).padStart(4, "0")}`,
        `hl${index.toString(36).padStart(4, "0")}`,
        full ? "HOST" : "INDIVIDUAL",
        "hldu0",
        full ? "Full room" : "Pair room",
        start,
        end,
        full ? 8 : 2,
        "UPCOMING",
      ],
    };
  });
  await pool.query(
    `INSERT INTO "Room" (id, code, kind, "hostId", title, "startAt", "endAt", capacity, status)
     VALUES ${rooms.values.join(", ")}`,
    rooms.params,
  );

  const seatParams = [];
  const seatValues = [];
  let seatSlot = 1;
  for (let room = 0; room < ROOMS; room += 1) {
    const count = room < FULL ? PEOPLE : 2;
    for (let person = 0; person < count; person += 1) {
      seatValues.push(`($${seatSlot}, $${seatSlot + 1}, $${seatSlot + 2})`);
      seatParams.push(`hlds${room}-${person}`, `hldr${String(room).padStart(4, "0")}`, `hldu${person}`);
      seatSlot += 3;
    }
  }
  await pool.query(
    `INSERT INTO "Seat" (id, "roomId", "userId") VALUES ${seatValues.join(", ")}`,
    seatParams,
  );

  await pool.query(
    `INSERT INTO "MeetingFile" (id, "roomId", "userId", name, size, "contentType", "cloudinaryId", "resourceType")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    ["hldfile", "hldr0000", "hldu0", "notes.pdf", 1200, "application/pdf", "hold-load/notes", "raw"],
  );

  const media = process.env.LIVEKIT_URL ?? "";
  report.mediaOffNext = media.startsWith("wss://") && !media.includes(":3000");

  const call = await fetch("http://127.0.0.1:3000/api/call/hold-load");
  report.callGone = call.status;

  if (process.env.REDIS_URL) {
    const subscriber = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 });
    const publisher = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 });
    const received = [];
    await subscriber.subscribe("room:hldr0000");
    subscriber.on("message", (_channel, body) => received.push(body));
    for (let line = 0; line < 3; line += 1) {
      await publisher.publish("room:hldr0000", JSON.stringify({ type: "chat", id: `hold-${line}`, body: `line ${line}` }));
    }
    const deadline = Date.now() + 4000;
    while (received.length < 3 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    report.chatReceived = received.length;
    subscriber.disconnect();
    publisher.disconnect();
  }

  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    const closed = await pool.query(
      `SELECT COUNT(*)::int AS count FROM "Room" WHERE id LIKE 'hldr%' AND status = 'PAST'`,
    );
    report.closedByWorker = closed.rows[0].count;
    if (report.closedByWorker >= DUE) break;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  const counts = await pool.query(
    `SELECT COUNT(*)::int AS rooms,
            COUNT(*) FILTER (WHERE capacity = 2)::int AS pairs,
            COUNT(*) FILTER (WHERE capacity = 8)::int AS full,
            (SELECT COUNT(*)::int FROM "Seat" WHERE id LIKE 'hlds%') AS seats,
            (SELECT COUNT(*)::int FROM "MeetingFile" WHERE id = 'hldfile') AS files
     FROM "Room" WHERE id LIKE 'hldr%'`,
  );
  report.rooms = counts.rows[0].rooms;
  report.pairs = counts.rows[0].pairs;
  report.full = counts.rows[0].full;
  report.seats = counts.rows[0].seats;
  report.fileSaved = counts.rows[0].files === 1;
  console.log(JSON.stringify(report));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Load check failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await cleanup().catch(() => {});
    await pool.end();
  });
