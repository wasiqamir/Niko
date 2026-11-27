import { Suspense } from "react";
import { connection } from "next/server";
import { GuestNameGate } from "@/components/guest-name-gate";
import { HomeRedirect } from "@/components/meeting-room";
import { prisma } from "@/lib/prisma";
import { closeDueRooms } from "@/lib/rooms";
import { hashToken } from "@/lib/tokens";

export const metadata = { title: "Meeting" };

export default function GuestRoomPage(props: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#141027]" />}>
      <GuestRoom params={props.params} />
    </Suspense>
  );
}

async function GuestRoom({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  await closeDueRooms();
  const { token } = await params;
  const pass = await prisma.roomGuest.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { room: { select: { title: true, endAt: true, status: true } } },
  });
  if (!pass || pass.room.status !== "UPCOMING" || pass.room.endAt.getTime() <= Date.now()) return <HomeRedirect />;

  return <GuestNameGate token={token} title={pass.room.title} />;
}
