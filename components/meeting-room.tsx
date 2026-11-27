"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConnectionState, Room, RoomEvent, Track, VideoPresets, VideoQuality, type LocalParticipant, type RemoteParticipant } from "livekit-client";
import { RecordingPlay } from "@/components/recording-play";

export type RoomMessage = { id: string; body: string; at: string; userId: string; name: string };
export type RoomFile = { id: string; name: string; size: number; contentType: string; userName: string };
export type RoomPerson = { name: string; joinedAt: string; leftAt: string | null };

const CAMERA = VideoPresets.h1080;

type Tile = {
  id: string;
  name: string;
  camera: MediaStreamTrack | null;
  screen: MediaStreamTrack | null;
  speaking: boolean;
  local: boolean;
};

export function HomeRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return <div className="min-h-screen bg-[#f7f4ff]" />;
}

export function LiveRoom({
  code,
  title,
  endsAt,
  livekitUrl,
  livekitToken,
  socketUrl,
  socketToken,
  messages,
  selfId,
  isHost = false,
  recordingStatus = "none",
  exitTo = "/dashboard",
  visitor = false,
  displayName = "",
  startVideo = true,
  startMic = true,
}: {
  code: string;
  title: string;
  endsAt: string;
  livekitUrl: string;
  livekitToken: string;
  socketUrl: string;
  socketToken: string;
  messages: RoomMessage[];
  files: RoomFile[];
  selfId: string;
  isHost?: boolean;
  recordingStatus?: "none" | "recording" | "finishing" | "ready" | "failed";
  exitTo?: string;
  visitor?: boolean;
  displayName?: string;
  startVideo?: boolean;
  startMic?: boolean;
}) {
  const router = useRouter();
  const roomRef = useRef<Room | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [status, setStatus] = useState(livekitToken ? "Connecting…" : "Add the LiveKit keys in .env, then restart the app.");
  const [mic, setMic] = useState(startMic);
  const [cam, setCam] = useState(startVideo);
  const [timeLeft, setTimeLeft] = useState(() => formatRemaining(endsAt));
  const [sharing, setSharing] = useState(false);
  const [chat, setChat] = useState(messages);
  const [draft, setDraft] = useState("");
  const [chatNote, setChatNote] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [recordState, setRecordState] = useState(recordingStatus);
  const [recordNote, setRecordNote] = useState("");
  const socketRef = useRef<WebSocket | null>(null);
  const chatList = useRef<HTMLUListElement>(null);
  const dropRoom = useRef(false);

  useEffect(() => {
    const tick = () => setTimeLeft(formatRemaining(endsAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  useEffect(() => {
    const list = chatList.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [chat.length]);

  function releaseRoom(room: Room | null) {
    if (!room) return;
    if (room.state === ConnectionState.Connected || room.state === ConnectionState.Reconnecting || room.state === ConnectionState.SignalReconnecting) {
      room.disconnect();
    }
  }

  useEffect(() => {
    const end = Date.parse(endsAt);
    const timer = window.setInterval(() => {
      if (Date.now() >= end) {
        dropRoom.current = true;
        releaseRoom(roomRef.current);
        router.push(exitTo);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt, exitTo, router]);

  useEffect(() => {
    if (!socketToken || !socketUrl) return;
    const socket = new WebSocket(`${socketUrl}?token=${encodeURIComponent(socketToken)}`);
    socketRef.current = socket;
    socket.onmessage = (event) => {
      const data = JSON.parse(String(event.data)) as
        | { type: "history"; messages: RoomMessage[] }
        | ({ type: "chat" } & RoomMessage)
        | ({ type: "file" } & RoomFile & { userName: string })
        | { type: "error"; body: string }
        | { type: "notice"; body: string };
      if (data.type === "history") setChat(data.messages);
      if (data.type === "chat") {
        setChat((current) => (current.some((item) => item.id === data.id) ? current : [...current, data]));
      }
      if (data.type === "error") setChatNote(data.body);
      if (data.type === "notice") {
        dropRoom.current = true;
        releaseRoom(roomRef.current);
        router.push(exitTo);
      }
    };
    return () => socket.close();
  }, [exitTo, socketToken, socketUrl, router]);

  useEffect(() => {
    if (!livekitUrl || !livekitToken) return;
    const room = new Room({
      adaptiveStream: { pixelDensity: "screen" },
      dynacast: true,
      videoCaptureDefaults: { resolution: CAMERA.resolution },
      publishDefaults: {
        simulcast: true,
        videoEncoding: CAMERA.encoding,
        videoSimulcastLayers: [VideoPresets.h720, VideoPresets.h360],
        degradationPreference: "maintain-resolution",
        screenShareEncoding: { maxBitrate: 5_000_000, maxFramerate: 30 },
      },
    });
    roomRef.current = room;
    dropRoom.current = false;
    let cancelled = false;
    const abandoned = () => cancelled || dropRoom.current;
    const refresh = () => setTiles(readTiles(room));
    const unlockAudio = () => {
      void room.startAudio().then(() => {
        window.removeEventListener("pointerdown", unlockAudio);
      }).catch(() => undefined);
    };
    window.addEventListener("pointerdown", unlockAudio);
    room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      if (track.kind === Track.Kind.Video && "setVideoQuality" in publication) {
        publication.setVideoQuality(VideoQuality.HIGH);
      }
      if (track.kind === Track.Kind.Audio && participant.identity !== room.localParticipant.identity) {
        const element = track.attach();
        element.autoplay = true;
        element.dataset.nikoAudio = participant.identity;
        document.body.appendChild(element);
      }
      refresh();
    });
    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      if (track.kind === Track.Kind.Audio) track.detach().forEach((element) => element.remove());
      refresh();
    });
    room.on(RoomEvent.TrackMuted, refresh);
    room.on(RoomEvent.TrackUnmuted, refresh);
    room.on(RoomEvent.LocalTrackPublished, refresh);
    room.on(RoomEvent.LocalTrackUnpublished, refresh);
    room.on(RoomEvent.ActiveSpeakersChanged, refresh);
    room.on(RoomEvent.ParticipantConnected, refresh);
    room.on(RoomEvent.ParticipantDisconnected, refresh);
    room.on(RoomEvent.ParticipantNameChanged, refresh);
    room.on(RoomEvent.Disconnected, () => {
      if (Date.now() >= Date.parse(endsAt)) router.push(exitTo);
    });
    void room
      .connect(livekitUrl, livekitToken)
      .then(async () => {
        if (abandoned()) {
          releaseRoom(room);
          return;
        }
        if (displayName) await room.localParticipant.setName(displayName).catch(() => undefined);
        if (startMic) await room.localParticipant.setMicrophoneEnabled(true);
      })
      .then(() => {
        if (abandoned()) return;
        unlockAudio();
      })
      .then(() => {
        if (abandoned()) return;
        if (startVideo) return room.localParticipant.setCameraEnabled(true, { resolution: CAMERA.resolution });
      })
      .then(() => {
        if (abandoned()) return;
        setStatus("");
        refresh();
      })
      .catch((error: unknown) => {
        if (abandoned()) return;
        setStatus(error instanceof Error ? error.message : "The video room did not connect.");
      });
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unlockAudio);
      document.querySelectorAll("[data-niko-audio]").forEach((element) => element.remove());
      releaseRoom(room);
      if (roomRef.current === room) roomRef.current = null;
    };
  }, [displayName, endsAt, exitTo, livekitToken, livekitUrl, startMic, startVideo]);

  const shown = tiles.map((tile) => (tile.local && !cam ? { ...tile, camera: null } : tile));
  const localName = shown.find((tile) => tile.local)?.name || "You";
  const screenTaken = shown.some((tile) => !tile.local && tile.screen);
  const stageScreen = shown.find((tile) => tile.screen);
  const others = shown.filter((tile) => !tile.local);
  const otherLive = others.find((tile) => tile.speaking && tile.camera) ?? others.find((tile) => tile.camera);
  const selfLive = shown.find((tile) => tile.local);
  const featured = otherLive ?? (others.length === 0 ? selfLive : undefined);
  const stage = stageScreen
    ? { track: stageScreen.screen, name: `${stageScreen.name} is sharing`, speaking: stageScreen.speaking }
    : featured?.camera
      ? { track: featured.camera, name: featured.name, speaking: featured.speaking }
      : null;
  const thumbs = shown.filter((tile) => tile.camera && tile.id !== (stageScreen?.id ?? featured?.id));
  const offName = others[0]?.name ?? (tiles.length === 0 ? status || "Connecting…" : localName);
  const speakers = shown.filter((tile) => tile.speaking);
  const localSpeaking = shown.some((tile) => tile.local && tile.speaking);

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    const next = !room.localParticipant.isMicrophoneEnabled;
    await room.startAudio().catch(() => undefined);
    await room.localParticipant.setMicrophoneEnabled(next);
    setMic(next);
  }

  async function toggleCam() {
    const room = roomRef.current;
    if (!room) return;
    const next = !room.localParticipant.isCameraEnabled;
    setCam(next);
    try {
      await room.localParticipant.setCameraEnabled(next, { resolution: CAMERA.resolution });
    } catch {
      setCam(room.localParticipant.isCameraEnabled);
    }
  }

  async function toggleShare() {
    const room = roomRef.current;
    if (!room || (screenTaken && !sharing)) return;
    const next = !room.localParticipant.isScreenShareEnabled;
    await room.localParticipant.setScreenShareEnabled(next, {
      resolution: { width: 1920, height: 1080, frameRate: 30 },
      contentHint: "detail",
    });
    setSharing(next);
  }

  function sendChat() {
    const body = draft.trim();
    if (!body || !socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setChatNote(socketToken ? "Chat is still connecting." : "Add REDIS_URL, then restart the app.");
      return;
    }
    socketRef.current.send(JSON.stringify({ type: "chat", body }));
    setDraft("");
    setChatNote("");
  }

  async function toggleRecord() {
    const action = recordState === "recording" ? "stop" : "start";
    const response = await fetch(`/api/rooms/${code}/recording`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setRecordNote(data.error ?? "The recording did not change.");
      return;
    }
    setRecordNote("");
    setRecordState(action === "start" ? "recording" : "finishing");
  }

  async function leave() {
    if (!visitor) await fetch(`/api/rooms/${code}/leave`, { method: "POST" });
    dropRoom.current = true;
    releaseRoom(roomRef.current);
    router.push(exitTo);
  }

  const shareLabel = screenTaken && !sharing ? "Taken" : sharing ? "Stop" : "Share";
  const recordLabel = recordState === "recording" ? "Stop" : recordState === "finishing" ? "Saving" : recordState === "ready" ? "Saved" : "Record";

  return (
    <div className="fixed inset-0 z-10 flex flex-col overflow-hidden bg-[#141027] font-[family-name:var(--font-jakarta)] text-white lg:flex-row">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="shrink-0 px-3 py-2 sm:px-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-[16px] font-extrabold sm:text-[18px]">{title}</h1>
            </div>
            <p className="shrink-0 text-right">
              <span className="block text-[11px] font-bold text-white/60">40 min</span>
              <span className="block text-[22px] font-extrabold tabular-nums leading-none">{timeLeft}</span>
            </p>
          </div>
        </header>
        <div className="relative mx-2 mb-2 min-h-0 flex-1 overflow-hidden rounded-[24px] bg-[#6d4dff] sm:mx-3 sm:mb-3 sm:rounded-[28px]">
          {stage?.track ? <VideoTile track={stage.track} /> : <CameraOff name={offName} waiting={tiles.length === 0} speaking={!stage && (others[0]?.speaking ?? localSpeaking)} />}
          {speakers.length > 0 ? (
            <div className="absolute top-3 right-3 z-10 flex max-h-[30%] flex-col items-end gap-1 overflow-hidden">
              {speakers.map((person) => (
                <span key={person.id} className="inline-flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-bold">
                  <VoiceBars />
                  <span className="max-w-[9rem] truncate">{person.name}</span>
                </span>
              ))}
            </div>
          ) : null}
          {stage ? (
            <p className="absolute top-3 left-3 z-10 inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-[12px] font-bold">
              {stage.speaking ? <VoiceBars /> : null}
              {stage.name}
            </p>
          ) : null}
          {thumbs.length > 0 ? (
            <div className="absolute bottom-[4.75rem] left-3 z-10 flex max-w-[70%] gap-2 overflow-x-auto">
              {thumbs.map((tile) => (
                <div key={tile.id} className={`relative h-16 w-28 shrink-0 overflow-hidden rounded-2xl bg-[#1d1733] shadow-lg sm:h-[4.5rem] sm:w-32 ${tile.speaking ? "ring-2 ring-[#3dcb8a]" : ""}`}>
                  {tile.camera ? <VideoTile track={tile.camera} muted={tile.local} /> : null}
                  <p className="absolute bottom-1 left-1.5 inline-flex items-center gap-1 text-[10px] font-bold">
                    {tile.speaking ? <VoiceBars /> : null}
                    <span className="max-w-[4.5rem] truncate">{tile.name}</span>
                  </p>
                </div>
              ))}
            </div>
          ) : null}
          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/10 bg-[#141027]/75 px-2 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
              <RoomButton onClick={() => void toggleMic()} label={mic ? "Mute" : "Unmute"} tone={mic ? "bg-white/15" : "bg-[#ff4d6d]"}>{mic ? <MicIcon /> : <MicOffIcon />}</RoomButton>
              <RoomButton onClick={() => void toggleCam()} label={cam ? "Camera" : "Cam on"} tone={cam ? "bg-white/15" : "bg-[#ff4d6d]"}>{cam ? <CameraIcon /> : <CameraOffIcon />}</RoomButton>
              <RoomButton disabled={screenTaken && !sharing} onClick={() => void toggleShare()} label={shareLabel} tone={sharing ? "bg-[#6d4dff]" : "bg-white/15"}><ShareIcon /></RoomButton>
              {isHost ? (
                <>
                  <RoomButton disabled={recordState === "finishing" || recordState === "ready"} onClick={() => void toggleRecord()} label={recordLabel} tone="bg-[#ff4d6d]"><RecordIcon /></RoomButton>
                  <RoomButton
                    onClick={() => {
                      void navigator.clipboard.writeText(`${window.location.origin}/room/${code}`).then(() => {
                        setLinkCopied(true);
                        window.setTimeout(() => setLinkCopied(false), 1600);
                      });
                    }}
                    label={linkCopied ? "Copied" : "Link"}
                    tone={linkCopied ? "bg-[#3dcb8a]" : "bg-white/15"}
                  >
                    {linkCopied ? <CheckIcon /> : <LinkIcon />}
                  </RoomButton>
                </>
              ) : null}
              <RoomButton onClick={() => void leave()} label="Leave" tone="bg-white/15"><LeaveIcon /></RoomButton>
            </div>
          </div>
          {isHost && recordNote ? <p className="absolute inset-x-0 bottom-[4.6rem] z-20 px-4 text-center text-[12px] text-[#ffb4c2]">{recordNote}</p> : null}
        </div>
      </section>
      {visitor ? null : <aside className="flex h-[16%] min-h-[7.5rem] w-full shrink-0 flex-col border-t border-white/10 bg-[#161226] lg:h-full lg:w-[200px] lg:border-t-0 lg:border-l xl:w-[220px]">
        <div className="flex min-h-0 flex-1 flex-col px-2.5 pt-2.5 pb-2">
          <div className="flex shrink-0 items-center justify-between">
            <h2 className="text-[13px] font-extrabold tracking-tight">Chat</h2>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/70">{chat.length}</span>
          </div>
          <ul ref={chatList} className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-y-contain pe-1 [scrollbar-color:#9b8cff_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]">
            {chat.length === 0 ? (
              <li className="flex flex-1 items-center justify-center px-4 text-center">
                <p className="text-[12.5px] leading-5 text-white/45">Messages in this room show up here.</p>
              </li>
            ) : null}
            {chat.map((message) => {
              const mine = message.userId === selfId;
              return (
                <li key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[88%] px-3 py-2 text-[13px] ${mine ? "rounded-2xl rounded-br-md bg-[#6d4dff]" : "rounded-2xl rounded-bl-md bg-white/[0.08]"}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[11px] font-bold text-white/70">{mine ? "You" : message.name}</p>
                      <time className="shrink-0 text-[10px] font-semibold text-white/45">{formatChatTime(message.at)}</time>
                    </div>
                    <p className="mt-0.5 break-words leading-5">{message.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          {chatNote ? <p className="mt-2 shrink-0 text-[12px] font-semibold text-[#ffb4c2]">{chatNote}</p> : null}
          <form
            className="mt-2.5 flex shrink-0 items-center gap-1 rounded-2xl border border-white/10 bg-black/25 p-1 pl-3"
            onSubmit={(event) => {
              event.preventDefault();
              sendChat();
            }}
          >
            <input value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)} placeholder="Message the room" className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-white/35" />
            <button type="submit" disabled={!draft.trim()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#6d4dff] px-3 text-[12px] font-bold disabled:opacity-40"><SendIcon /> Send</button>
          </form>
        </div>
      </aside>}
    </div>
  );
}

export function PastRoom({
  code,
  title,
  host,
  people,
  attendance,
  messages,
  files,
  recording,
}: {
  code: string;
  title: string;
  host: string;
  people: string[];
  attendance: RoomPerson[];
  messages: RoomMessage[];
  files: RoomFile[];
  recording: { status: string; length: string } | null;
}) {
  const [preview, setPreview] = useState<{ url: string; contentType: string; name: string } | null>(null);
  const [note, setNote] = useState("");

  async function openFile(id: string) {
    const response = await fetch(`/api/rooms/${code}/files/${id}`);
    const data = (await response.json()) as { url?: string; contentType?: string; name?: string; error?: string };
    if (!response.ok || !data.url) {
      setNote(data.error ?? "That file could not be opened.");
      return;
    }
    setPreview({ url: data.url, contentType: data.contentType ?? "", name: data.name ?? "File" });
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 font-[family-name:var(--font-jakarta)] text-[#1c1733]">
      <a href="/dashboard" className="text-[13px] font-bold text-[#6d4dff]">Back to the dashboard</a>
      <h1 className="mt-3 text-[2rem] font-extrabold tracking-tight">{title}</h1>
      <p className="mt-1 text-[14px] text-[#6f6a86]">Host · {host}</p>
      <p className="mt-1 text-[14px] text-[#6f6a86]">People · {people.join(", ") || "No seats"}</p>
      <section className="mt-6 rounded-[24px] bg-white p-4 shadow-sm">
        <h2 className="text-[15px] font-extrabold">Attendance</h2>
        <ul className="mt-3 space-y-2 text-[13px]">
          {attendance.length === 0 ? <li className="text-[#8a84a8]">Nobody joined this room.</li> : null}
          {attendance.map((row, index) => (
            <li key={`${row.name}-${index}`} className="flex justify-between gap-3">
              <span className="font-bold">{row.name}</span>
              <span className="text-[#6f6a86]">Joined {row.joinedAt}{row.leftAt ? ` · Left ${row.leftAt}` : " · Still marked in"}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <h2 className="text-[15px] font-extrabold">Chat</h2>
        <ul className="mt-3 space-y-2 text-[13px]">
          {messages.length === 0 ? <li className="text-[#8a84a8]">No messages.</li> : null}
          {messages.map((message) => (
            <li key={message.id}>
              <span className="font-bold">{message.name}</span> <span className="text-[#8a84a8]">{message.at}</span>
              <p>{message.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <h2 className="text-[15px] font-extrabold">Files</h2>
        {note ? <p className="mt-2 text-[12px] text-[#9b2550]">{note}</p> : null}
        <ul className="mt-3 space-y-2">
          {files.length === 0 ? <li className="text-[13px] text-[#8a84a8]">No files.</li> : null}
          {files.map((file) => (
            <li key={file.id}>
              <button type="button" onClick={() => void openFile(file.id)} className="text-left text-[13px] font-bold text-[#6d4dff]">
                {file.name} · {file.userName} · {sizeLabel(file.size)}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-3 rounded-[24px] bg-white p-4 shadow-sm">
        <h2 className="text-[15px] font-extrabold">Recording</h2>
        {!recording ? <p className="mt-3 text-[13px] text-[#8a84a8]">No recording for this meeting.</p> : null}
        {recording?.status === "ready" ? (
          <div className="mt-3">
            <p className="text-[13px] text-[#6f6a86]">{recording.length}</p>
            <RecordingPlay code={code} />
          </div>
        ) : null}
        {recording && recording.status !== "ready" ? <p className="mt-3 text-[13px] text-[#8a84a8]">The recording is still saving.</p> : null}
      </section>
      {preview ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-3xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-bold">{preview.name}</p>
              <button type="button" onClick={() => setPreview(null)}>Close</button>
            </div>
            {preview.contentType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.url} alt={preview.name} className="max-h-[70vh] w-full object-contain" />
            ) : (
              <PdfView url={preview.url} />
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.07.07l2.12-2.12a5 5 0 0 0-7.07-7.07L10.5 5.5" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.07-.07L4.8 13.05a5 5 0 0 0 7.07 7.07L13.5 18.5" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="M5 12.5 9.5 17 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CameraOff({ name, waiting, speaking = false }: { name: string; waiting: boolean; speaking?: boolean }) {
  return (
    <div className={`grid h-full w-full place-items-center px-6 text-center ${waiting ? "bg-[#1d1733]" : "bg-[#6d4dff]"}`}>
      <div className="flex max-w-full flex-col items-center gap-3">
        {speaking ? <VoiceBars large /> : null}
        <p className={waiting ? "text-[14px] text-white/70" : "max-w-full truncate text-[1.75rem] font-extrabold tracking-tight text-white sm:text-[2.25rem]"}>{name}</p>
      </div>
    </div>
  );
}

function VoiceBars({ large = false }: { large?: boolean }) {
  return (
    <span className={`inline-flex items-end gap-[2px] ${large ? "h-8" : "h-3.5"}`} aria-label="Speaking">
      {[0, 0.15, 0.3].map((delay) => (
        <span
          key={delay}
          className={`origin-bottom rounded-full bg-[#3dcb8a] ${large ? "w-1.5" : "w-[3px]"}`}
          style={{ height: "100%", animation: `niko-voice 0.75s ease-in-out ${delay}s infinite` }}
        />
      ))}
    </span>
  );
}

function RoomButton({
  label,
  onClick,
  disabled,
  tone = "bg-white/10",
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold disabled:opacity-50 sm:text-[13px] ${tone}`}>
      {children}
      {label}
    </button>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" strokeLinecap="round" />
      <path d="M19 11a7 7 0 0 1-14 0M12 18v3" strokeLinecap="round" />
    </svg>
  );
}

function MicOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.3-1.9" strokeLinecap="round" />
      <path d="M19 11a7 7 0 0 1-1.2 3.9M5 11a7 7 0 0 0 9.5 6.5M12 18v3M4 4l16 16" strokeLinecap="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="2" y="7" width="13" height="10" rx="2" />
      <path d="M15 10.5l7-3.5v10l-7-3.5z" strokeLinejoin="round" />
    </svg>
  );
}

function CameraOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 7h8.5M16 10.5l6-3.5v10l-4.2-2.1M9.5 17H4a2 2 0 0 1-2-2V9" strokeLinecap="round" />
      <path d="M4 4l16 16" strokeLinecap="round" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" strokeLinecap="round" />
    </svg>
  );
}

function RecordIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="6" fill="currentColor" />
    </svg>
  );
}

function LeaveIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M7 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" strokeLinecap="round" />
      <path d="M10 12h10M16 8l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 12l16-8-6 16-2-6z" strokeLinejoin="round" />
    </svg>
  );
}

function formatRemaining(endsAt: string) {
  const left = Math.max(0, Date.parse(endsAt) - Date.now());
  const total = Math.floor(left / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatChatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" });
}

function VideoTile({ track, muted = false }: { track: MediaStreamTrack; muted?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = new MediaStream([track]);
    void element.play().catch(() => undefined);
    return () => {
      element.srcObject = null;
    };
  }, [track]);
  return <video ref={ref} autoPlay playsInline muted={muted} className="h-full w-full object-cover" />;
}

function PdfView({ url }: { url: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancel = false;
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const doc = await pdfjs.getDocument({ url }).promise;
        if (cancel || !host.current) return;
        host.current.replaceChildren();
        for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
          const page = await doc.getPage(pageNumber);
          const viewport = page.getViewport({ scale: 1.15 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = "mb-3 w-full bg-white";
          const context = canvas.getContext("2d");
          if (!context) continue;
          await page.render({ canvasContext: context, canvas, viewport }).promise;
          if (cancel || !host.current) return;
          host.current.appendChild(canvas);
        }
      } catch {
        if (!cancel) setFailed(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [url]);
  if (failed) return <iframe title="PDF" src={url} className="h-[70vh] w-full rounded-2xl bg-white" />;
  return <div ref={host} />;
}

function liveTrack(person: LocalParticipant | RemoteParticipant, source: Track.Source) {
  const publication = person.getTrackPublication(source);
  if (!publication || publication.isMuted) return null;
  const track = publication.track?.mediaStreamTrack;
  if (!track || track.readyState === "ended" || track.muted) return null;
  return track;
}

function readTiles(room: Room): Tile[] {
  const people: Array<LocalParticipant | RemoteParticipant> = [room.localParticipant, ...room.remoteParticipants.values()];
  return people.map((person) => ({
    id: person.identity,
    name: person.name || "Guest",
    camera: liveTrack(person, Track.Source.Camera),
    screen: liveTrack(person, Track.Source.ScreenShare),
    speaking: person.isSpeaking,
    local: person === room.localParticipant,
  }));
}

function sizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
