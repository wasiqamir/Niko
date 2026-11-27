"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { participantToken } from "@/lib/livekit";
import { prisma } from "@/lib/prisma";
import { createHostRoom, createIndividualRoom, createInstantRoom, closeDueRooms, deleteUpcomingRoom, takeSeat } from "@/lib/rooms";
import { hashToken } from "@/lib/tokens";

export type RoomFormState = { error?: string };

export async function createIndividualMeeting(_state: RoomFormState, formData: FormData): Promise<RoomFormState> {
  const user = await getCurrentUser();
  const result = await createIndividualRoom({
    guestId: user.id,
    hostEmail: String(formData.get("hostEmail") ?? ""),
    date: String(formData.get("date") ?? ""),
    time: String(formData.get("startTime") ?? ""),
  });
  if (!("code" in result)) return { error: result.error };
  revalidatePath("/dashboard");
  redirect("/dashboard#meetings");
}

export async function createHostMeeting(_state: RoomFormState, formData: FormData): Promise<RoomFormState> {
  const user = await getCurrentUser();
  const guestEmails = formData.getAll("guests").map(String);
  const result = await createHostRoom({
    hostId: user.id,
    title: String(formData.get("title") ?? ""),
    date: String(formData.get("date") ?? ""),
    time: String(formData.get("startTime") ?? ""),
    guestEmails,
    startVideo: formData.get("startVideo") !== "0",
    startMic: formData.get("startMic") !== "0",
  });
  if (!("code" in result)) return { error: result.error };
  revalidatePath("/dashboard");
  const mailed = guestEmails.some((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
  redirect(mailed ? "/dashboard?mailed=1#meetings" : "/dashboard#meetings");
}

export type GuestJoinResult =
  | { error: string }
  | {
      code: string;
      title: string;
      endsAt: string;
      livekitUrl: string;
      livekitToken: string;
      selfId: string;
      hostId: string;
      startVideo: boolean;
      startMic: boolean;
    };

export async function joinOpenRoomByName(code: string, name: string, identity: string): Promise<GuestJoinResult> {
  const cleaned = name.trim().replace(/\s+/g, " ").replace(/[\u0000-\u001F]/g, "");
  if (cleaned.length < 1 || cleaned.length > 40) return { error: "Enter your name." };
  if (!/^guest_[0-9a-f-]{36}$/i.test(identity)) return { error: "Enter your name." };
  await closeDueRooms();
  const room = await prisma.room.findUnique({
    where: { code },
    select: { code: true, title: true, endAt: true, status: true, hostId: true, startVideo: true, startMic: true },
  });
  if (!room || room.status !== "UPCOMING" || room.endAt.getTime() <= Date.now()) {
    return { error: "This meeting is closed." };
  }
  const live = await participantToken(room.code, identity, cleaned);
  if (!live) return { error: "The video room is not ready." };
  return {
    code: room.code,
    title: room.title,
    endsAt: room.endAt.toISOString(),
    livekitUrl: live.url,
    livekitToken: live.token,
    selfId: identity,
    hostId: room.hostId,
    startVideo: room.startVideo,
    startMic: room.startMic,
  };
}

export async function joinGuestByName(token: string, name: string): Promise<GuestJoinResult> {
  const cleaned = name.trim().replace(/\s+/g, " ").replace(/[\u0000-\u001F]/g, "");
  if (cleaned.length < 1 || cleaned.length > 40) return { error: "Enter your name." };
  await closeDueRooms();
  const pass = await prisma.roomGuest.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { room: { select: { code: true, title: true, endAt: true, status: true, hostId: true, startVideo: true, startMic: true } } },
  });
  if (!pass || pass.room.status !== "UPCOMING" || pass.room.endAt.getTime() <= Date.now()) {
    return { error: "This meeting is closed." };
  }
  const live = await participantToken(pass.room.code, `guest_${pass.id}`, cleaned);
  if (!live) return { error: "The video room is not ready." };
  return {
    code: pass.room.code,
    title: pass.room.title,
    endsAt: pass.room.endAt.toISOString(),
    livekitUrl: live.url,
      livekitToken: live.token,
      selfId: `guest_${pass.id}`,
      hostId: pass.room.hostId,
      startVideo: pass.room.startVideo,
      startMic: pass.room.startMic,
    };
}

export async function startInstantMeeting(_state: { error?: string } | null) {
  const user = await getCurrentUser();
  const result = await createInstantRoom(user.id);
  if (!("code" in result)) return result;
  revalidatePath("/dashboard");
  redirect(`/room/${result.code}`);
}

export async function deleteUpcomingMeeting(code: string) {
  const user = await getCurrentUser();
  const result = await deleteUpcomingRoom(user.id, code);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/meetings");
  return result;
}

export async function joinHostRoom(formData: FormData) {
  const user = await getCurrentUser();
  const code = String(formData.get("code") ?? "");
  const room = await prisma.room.findUnique({ where: { code }, select: { id: true } });
  if (!room) redirect("/dashboard");
  const result = await takeSeat(room.id, user.id);
  if ("error" in result && result.error) redirect(`/room/${code}?error=${encodeURIComponent(result.error)}`);
  revalidatePath("/dashboard");
  redirect(`/room/${code}`);
}
