import "server-only";

import { EgressStatus, type EgressInfo } from "livekit-server-sdk";
import { cloudinaryReady, signedVideoUrl, uploadVideoFromUrl } from "@/lib/cloudinary";
import { liveKitMediaUrl } from "@/lib/livekit";
import { prisma } from "@/lib/prisma";
import { presignRecordingGet, recordingBucket, recordingObjectKey, recordingStorageMessage } from "@/lib/recording-storage";

const FINISH_WINDOW_MS = 15 * 60 * 1000;

function liveKitHost() {
  const url = liveKitMediaUrl();
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return null;
  return {
    host: url.replace(/^wss:/, "https:").replace(/^ws:/, "http:"),
    key,
    secret,
  };
}

function recordingError(error: unknown) {
  const message = error instanceof Error ? error.message : "LiveKit could not start the recording.";
  if (/invalid token/i.test(message)) {
    return "LiveKit refused the API key. Copy the key and secret from the same project, save .env, and restart.";
  }
  if (/field: output|storage|bucket|AccessDenied|InvalidAccessKey/i.test(message)) {
    return recordingStorageMessage();
  }
  return "LiveKit could not start the recording.";
}

export async function startRecording(roomId: string, userId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, code: true, hostId: true, status: true, endAt: true, recording: { select: { id: true, status: true } } },
  });
  if (!room || room.hostId !== userId) return { error: "Only the host can record." };
  if (room.status !== "UPCOMING" || room.endAt.getTime() <= Date.now()) return { error: "This meeting has ended." };
  if (room.recording && room.recording.status !== "FAILED") return { error: "This meeting already has a recording." };
  const creds = liveKitHost();
  if (!creds) return { error: "Add the LiveKit keys, then restart the app." };
  if (!cloudinaryReady()) return { error: "Add the Cloudinary keys, then restart the app." };
  const bucket = recordingBucket();
  if (!bucket) return { error: recordingStorageMessage() };
  if (room.recording?.status === "FAILED") {
    await prisma.recording.delete({ where: { id: room.recording.id } });
  }

  const recording = await prisma.recording.create({
    data: { roomId: room.id, userId, startedAt: new Date(), status: "RECORDING" },
  });
  try {
    const { EgressClient, EncodedFileOutput, EncodedFileType, S3Upload } = await import("livekit-server-sdk");
    const egress = new EgressClient(creds.host, creds.key, creds.secret);
    const info = await egress.startRoomCompositeEgress(
      room.code,
      new EncodedFileOutput({
        fileType: EncodedFileType.MP4,
        filepath: `niko/${room.code}-{time}.mp4`,
        disableManifest: false,
        output: {
          case: "s3",
          value: new S3Upload({
            accessKey: bucket.accessKey,
            secret: bucket.secret,
            region: bucket.region,
            endpoint: bucket.endpoint,
            bucket: bucket.bucket,
            forcePathStyle: Boolean(bucket.endpoint),
          }),
        },
      }),
    );
    await prisma.recording.update({ where: { id: recording.id }, data: { egressId: info.egressId } });
    return { ok: true };
  } catch (error) {
    console.error(error);
    await prisma.recording.delete({ where: { id: recording.id } }).catch(() => undefined);
    return { error: recordingError(error) };
  }
}

export async function endRoomRecording(roomId: string) {
  const recording = await prisma.recording.findUnique({ where: { roomId } });
  if (!recording || recording.status !== "RECORDING") return;
  const creds = liveKitHost();
  if (creds && recording.egressId) {
    try {
      const { EgressClient } = await import("livekit-server-sdk");
      const egress = new EgressClient(creds.host, creds.key, creds.secret);
      await egress.stopEgress(recording.egressId);
    } catch (error) {
      console.error("Stopping the recording failed", error);
    }
  }
  await prisma.recording.update({
    where: { id: recording.id },
    data: { status: "FINISHING", endedAt: recording.endedAt ?? new Date() },
  });
}

export async function stopRecording(roomId: string, userId: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, select: { hostId: true } });
  if (!room || room.hostId !== userId) return { error: "Only the host can stop the recording." };
  await endRoomRecording(roomId);
  await settleRecordings();
  return { ok: true };
}

export async function settleRecordings() {
  const pending = await prisma.recording.findMany({
    where: { status: "FINISHING", egressId: { not: null } },
    select: { id: true, egressId: true, startedAt: true, endedAt: true },
  });
  for (const recording of pending) {
    await settleOne(recording).catch((error) => console.error("Recording save failed", error));
  }
}

async function settleOne(recording: { id: string; egressId: string | null; startedAt: Date; endedAt: Date | null }) {
  if (!recording.egressId) return;
  const creds = liveKitHost();
  if (!creds || !cloudinaryReady()) return;
  const { EgressClient } = await import("livekit-server-sdk");
  const egress = new EgressClient(creds.host, creds.key, creds.secret);
  const listed = await egress.listEgress({ egressId: recording.egressId });
  const info = listed[0];
  if (!info) return;
  if (info.status === EgressStatus.EGRESS_FAILED || info.status === EgressStatus.EGRESS_ABORTED || info.status === EgressStatus.EGRESS_LIMIT_REACHED) {
    await prisma.recording.update({ where: { id: recording.id }, data: { status: "FAILED", endedAt: recording.endedAt ?? new Date() } });
    return;
  }
  if (info.status !== EgressStatus.EGRESS_COMPLETE) {
    if (recording.endedAt && Date.now() - recording.endedAt.getTime() > FINISH_WINDOW_MS) {
      await prisma.recording.update({ where: { id: recording.id }, data: { status: "FAILED" } });
    }
    return;
  }
  const file = await fetchableFile(info);
  if (!file) {
    await prisma.recording.update({ where: { id: recording.id }, data: { status: "FAILED", endedAt: recording.endedAt ?? new Date() } });
    console.error("Recording finished without a file LiveKit could hand to Cloudinary.");
    return;
  }
  const publicId = await saveRecordingFile(file, recording.id);
  const clock = recording.endedAt ? recording.endedAt.getTime() - recording.startedAt.getTime() : 0;
  const durationMs = file.durationMs > 0 ? file.durationMs : Math.max(0, clock);
  await prisma.recording.update({
    where: { id: recording.id },
    data: { status: "READY", cloudinaryId: publicId, durationMs, endedAt: recording.endedAt ?? new Date() },
  });
}

async function saveRecordingFile(file: { location: string; filename: string; durationMs: number }, recordingId: string) {
  if (file.location.startsWith("http")) {
    try {
      return await uploadVideoFromUrl(file.location, recordingId);
    } catch {
      console.error("Cloudinary could not fetch the LiveKit file link. Trying a signed bucket link.");
    }
  }
  const key = recordingObjectKey(file.filename, file.location);
  const signed = key ? presignRecordingGet(key) : null;
  if (!signed) throw new Error("Recording finished without a file Cloudinary can fetch.");
  return uploadVideoFromUrl(signed, recordingId);
}

async function fetchableFile(info: EgressInfo) {
  const direct = info.fileResults[0] ?? (info.result.case === "file" ? info.result.value : undefined);
  if (direct && (direct.location || direct.filename)) {
    return { location: direct.location ?? "", filename: direct.filename ?? "", durationMs: nanosToMs(direct.duration) };
  }
  if (info.manifestLocation?.startsWith("http")) {
    const response = await fetch(info.manifestLocation);
    if (response.ok) {
      const manifest = (await response.json()) as { files?: { location?: string }[] };
      const location = manifest.files?.find((file) => file.location?.startsWith("http"))?.location;
      if (location) return { location, filename: "", durationMs: nanosToMs(direct?.duration) };
    }
  }
  return null;
}

function nanosToMs(value: bigint | number | undefined) {
  if (value === undefined) return 0;
  const nanos = typeof value === "bigint" ? Number(value) : value;
  if (!Number.isFinite(nanos) || nanos <= 0) return 0;
  return Math.round(nanos / 1_000_000);
}

type RecordingView =
  | { error: string; status: 403 }
  | { status: "none" | "recording" | "finishing" | "failed"; title: string }
  | { status: "ready"; title: string; url: string; durationMs: number };

export async function recordingView(code: string, userId: string): Promise<RecordingView> {
  const room = await prisma.room.findFirst({
    where: { code, seats: { some: { userId } } },
    select: {
      title: true,
      recording: { select: { status: true, durationMs: true, cloudinaryId: true } },
    },
  });
  if (!room) return { error: "You are not in this meeting.", status: 403 as const };
  const recording = room.recording;
  if (!recording) return { status: "none" as const, title: room.title };
  if (recording.status !== "READY" || !recording.cloudinaryId) {
    return { status: recording.status.toLowerCase() as "recording" | "finishing" | "failed", title: room.title };
  }
  return {
    status: "ready" as const,
    title: room.title,
    url: signedVideoUrl(recording.cloudinaryId),
    durationMs: recording.durationMs ?? 0,
  };
}
