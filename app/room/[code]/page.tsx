import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { joinHostRoom } from "@/app/actions/rooms";
import { RoomNameGate } from "@/components/room-name-gate";
import { HomeRedirect, LiveRoom, PastRoom } from "@/components/meeting-room";
import { getOptionalUser } from "@/lib/auth";
import { participantToken } from "@/lib/livekit";
import { prisma } from "@/lib/prisma";
import { signRoomToken } from "@/lib/room-token";
import { closeDueRooms, markJoined } from "@/lib/rooms";
import { formatMinuteClock } from "@/lib/time";

export const metadata = { title: "Meeting room" };

export default function RoomPage(props: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string; guest?: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#141027]" />}>
      <Room params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Room({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string; guest?: string }> }) {
  await connection();
  const session = await getOptionalUser();
  if (session && !session.emailVerifiedAt) {
    redirect(`/check-email?email=${encodeURIComponent(session.email)}`);
  }
  const user = session;
  await closeDueRooms();
  const { code } = await params;
  const query = await searchParams;
  const room = await prisma.room.findUnique({
    where: { code },
    include: {
      host: { select: { id: true, name: true } },
      recording: { select: { status: true, durationMs: true } },
      seats: { include: { user: { select: { id: true, name: true } } } },
      attendance: { include: { user: { select: { name: true } } }, orderBy: { joinedAt: "asc" } },
      messages: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
      files: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!room) {
    if (!user) return <HomeRedirect />;
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5">
        <h1 className="text-3xl font-extrabold">That meeting is not here</h1>
        <Link href="/dashboard" className="mt-4 text-sm font-bold text-[#6d4dff]">Back to the dashboard</Link>
      </main>
    );
  }

  const open = room.status === "UPCOMING" && room.endAt.getTime() > Date.now();
  if (!user || (open && query.guest === "1" && room.hostId !== user?.id)) {
    if (!open) return <HomeRedirect />;
    return (
      <RoomNameGate code={room.code} title={room.title} />
    );
  }

  const seated = room.seats.some((seat) => seat.user.id === user.id);
  if (!seated) {
    const canJoin = open && room.kind === "HOST" && room.seats.length < room.capacity;
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5">
        <h1 className="text-3xl font-extrabold">{room.title}</h1>
        <p className="mt-3 text-[#6f6a86]">{canJoin ? "Take a seat to enter. A refresh keeps the same seat." : "This room is closed to new people."}</p>
        {query.error ? <p className="mt-3 text-sm text-[#9b2550]">{query.error}</p> : null}
        {canJoin ? (
          <form action={joinHostRoom} className="mt-5">
            <input type="hidden" name="code" value={room.code} />
            <button type="submit" className="h-11 rounded-full bg-[#6d4dff] px-4 text-sm font-bold text-white">Take a seat</button>
          </form>
        ) : (
          <Link href="/dashboard" className="mt-5 text-sm font-bold text-[#6d4dff]">Back to the dashboard</Link>
        )}
      </main>
    );
  }

  const messages = room.messages.map((message) => ({
    id: message.id,
    body: message.body,
    at: formatMinuteClock(message.createdAt),
    userId: message.userId,
    name: message.user.name,
  }));
  const files = room.files.map((file) => ({
    id: file.id,
    name: file.name,
    size: file.size,
    contentType: file.contentType,
    userName: file.user.name,
  }));

  if (!open) {
    return (
      <PastRoom
        code={room.code}
        title={room.title}
        host={room.host.name}
        people={room.seats.map((seat) => seat.user.name)}
        attendance={room.attendance.map((row) => ({
          name: row.user.name,
          joinedAt: formatMinuteClock(row.joinedAt),
          leftAt: row.leftAt ? formatMinuteClock(row.leftAt) : null,
        }))}
        messages={messages}
        files={files}
        recording={recordingCard(room.recording)}
      />
    );
  }

  await markJoined(room.id, user.id);
  const live = await participantToken(room.code, user.id, user.name);
  let socketToken = "";
  try {
    socketToken = signRoomToken(user.id, room.id);
  } catch {
    socketToken = "";
  }

  return (
    <LiveRoom
      code={room.code}
      title={room.title}
      endsAt={room.endAt.toISOString()}
      livekitUrl={live?.url ?? ""}
      livekitToken={live?.token ?? ""}
      socketUrl={process.env.NEXT_PUBLIC_MEETING_WS_URL ?? "ws://127.0.0.1:3001"}
      socketToken={socketToken}
      messages={messages}
      files={files}
      selfId={user.id}
      hostId={room.hostId}
      isHost={room.hostId === user.id}
      recordingStatus={roomStatus(room.recording?.status)}
      startVideo={room.startVideo}
      startMic={room.startMic}
    />
  );
}

function roomStatus(status: string | undefined) {
  if (status === "RECORDING") return "recording" as const;
  if (status === "FINISHING") return "finishing" as const;
  if (status === "READY") return "ready" as const;
  if (status === "FAILED") return "failed" as const;
  return "none" as const;
}

function recordingCard(recording: { status: string; durationMs: number | null } | null) {
  if (!recording) return null;
  const total = Math.max(0, Math.round((recording.durationMs ?? 0) / 1000));
  return {
    status: recording.status.toLowerCase(),
    length: recording.status === "READY" ? `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}` : "Saving",
  };
}

