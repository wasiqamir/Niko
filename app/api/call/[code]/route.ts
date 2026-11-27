import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({ error: "The mesh call has been removed. Open the meeting from your dashboard." }, { status: 410 });
}

export async function POST() {
  await connection();
  return Response.json({ error: "The mesh call has been removed." }, { status: 410 });
}
