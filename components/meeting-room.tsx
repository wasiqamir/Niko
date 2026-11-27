"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConnectionState, DisconnectReason, Room, RoomEvent, Track, VideoPresets, VideoQuality, type LocalParticipant, type RemoteParticipant } from "livekit-client";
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
  entire: boolean;
  speaking: boolean;
  micOn: boolean;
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
  socketToken,
  messages,
  selfId,
  hostId = "",
  isHost = false,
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
  hostId?: string;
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
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => formatRemaining(endsAt));
  const [sharing, setSharing] = useState(false);
  const [shareHidden, setShareHidden] = useState(false);
  const [monitorTrack, setMonitorTrack] = useState<MediaStreamTrack | null>(null);
  const [chat, setChat] = useState(messages);
  const [draft, setDraft] = useState("");
  const [chatNote, setChatNote] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [peopleNote, setPeopleNote] = useState("");
  const [permit, setPermit] = useState<{ title: string; body: string } | null>(null);
  const [endingNote, setEndingNote] = useState(false);
  const permitWait = useRef<((allowed: boolean) => void) | null>(null);
  const mediaChoice = useRef<boolean | null>(null);
  const endingShown = useRef(false);
  const chatList = useRef<HTMLUListElement>(null);
  const dropRoom = useRef(false);
  const camLock = useRef(false);

  useEffect(() => {
    const tick = () => {
      const left = Date.parse(endsAt) - Date.now();
      setTimeLeft(formatRemaining(endsAt));
      if (left <= 0) {
        setEndingNote(false);
        return;
      }
      if (!endingShown.current && left <= 3 * 60 * 1000) {
        endingShown.current = true;
        setEndingNote(true);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  const newestChatId = chat[chat.length - 1]?.id ?? "";
  useEffect(() => {
    const list = chatList.current;
    if (!list) return;
    list.scrollTop = 0;
  }, [newestChatId]);

function releaseRoom(room: Room | null) {
  if (!room || room.state === ConnectionState.Disconnected) return Promise.resolve();
  return room.disconnect().then(() => undefined).catch(() => undefined);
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
    if (!socketToken) return;
    let stop = false;
    async function pull() {
      const response = await fetch(`/api/rooms/${code}/chat`);
      if (!response.ok || stop) return;
      const data = (await response.json()) as { messages?: RoomMessage[] };
      if (stop || !data.messages) return;
      setChat(data.messages);
    }
    void pull();
    const timer = window.setInterval(() => void pull(), 2000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [code, socketToken]);

  useEffect(() => {
    if (!livekitUrl || !livekitToken) return;
    dropRoom.current = false;
    let cancelled = false;
    let shortSignal = false;
    const abandoned = () => cancelled || dropRoom.current;
    const meetingOpen = () => Date.now() < Date.parse(endsAt);
    const unlockAudio = () => {
      const room = roomRef.current;
      if (!room) return;
      void room.startAudio().then(() => {
        window.removeEventListener("pointerdown", unlockAudio);
      }).catch(() => undefined);
    };
    window.addEventListener("pointerdown", unlockAudio);

    const watch = (room: Room) => {
      const refresh = () => {
        if (roomRef.current === room) setTiles(readTiles(room));
      };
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
      room.on(RoomEvent.TrackMuted, (publication, participant) => {
        if (participant.identity === room.localParticipant.identity && publication.source === Track.Source.Microphone) setMic(false);
        refresh();
      });
      room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
        if (participant.identity === room.localParticipant.identity && publication.source === Track.Source.Microphone) setMic(true);
        refresh();
      });
      const syncLocal = (publication?: { source?: Track.Source }) => {
        if (roomRef.current !== room) return;
        setCam(room.localParticipant.isCameraEnabled);
        const sharingNow = room.localParticipant.isScreenShareEnabled;
        setSharing(sharingNow);
        if (!sharingNow || publication?.source === Track.Source.ScreenShare && sharingNow) setShareHidden(false);
        const media = room.localParticipant.getTrackPublication(Track.Source.ScreenShare)?.track?.mediaStreamTrack ?? null;
        if (!sharingNow) setMonitorTrack(null);
        else if (entireScreen(media)) setMonitorTrack((current) => (current && current.readyState === "live" ? current : media));
        refresh();
      };
      room.on(RoomEvent.LocalTrackPublished, syncLocal);
      room.on(RoomEvent.LocalTrackUnpublished, syncLocal);
      room.on(RoomEvent.ActiveSpeakersChanged, refresh);
      room.on(RoomEvent.ParticipantConnected, refresh);
      room.on(RoomEvent.ParticipantDisconnected, refresh);
      room.on(RoomEvent.ParticipantNameChanged, refresh);
    };

    async function openSignal() {
      let previous: Room | null = null;
      while (!abandoned() && meetingOpen()) {
        if (previous) {
          await releaseRoom(previous);
          if (abandoned() || !meetingOpen()) return;
          await new Promise((resolve) => window.setTimeout(resolve, 2000));
          if (abandoned() || !meetingOpen()) return;
        }
        const room = new Room({
          adaptiveStream: { pixelDensity: "screen" },
          dynacast: true,
          disconnectOnPageLeave: false,
          singlePeerConnection: !shortSignal,
          videoCaptureDefaults: { resolution: CAMERA.resolution },
          publishDefaults: {
            simulcast: true,
            videoEncoding: CAMERA.encoding,
            videoSimulcastLayers: [VideoPresets.h720, VideoPresets.h360],
            degradationPreference: "maintain-resolution",
            screenShareEncoding: { maxBitrate: 5_000_000, maxFramerate: 30 },
          },
        });
        previous = room;
        roomRef.current = room;
        watch(room);
        room.on(RoomEvent.Reconnected, () => {
          if (roomRef.current !== room) return;
          setStatus("");
          setTiles(readTiles(room));
        });
        try {
          await room.prepareConnection(livekitUrl, livekitToken);
          if (abandoned() || roomRef.current !== room) return;
          await room.connect(livekitUrl, livekitToken, { websocketTimeout: 20_000 });
          if (abandoned() || roomRef.current !== room) {
            await releaseRoom(room);
            return;
          }
          const leave = (room as unknown as { onPageLeave?: EventListener }).onPageLeave;
          if (leave) window.removeEventListener("freeze", leave);
          setStatus("");
          setTiles(readTiles(room));
          if (displayName) void room.localParticipant.setName(displayName).catch(() => undefined);
          unlockAudio();
          const closed = new Promise<void>((resolve) => {
            const finish = (reason?: DisconnectReason) => {
              room.off(RoomEvent.Disconnected, finish);
              if (reason === DisconnectReason.PARTICIPANT_REMOVED && !abandoned()) {
                dropRoom.current = true;
                router.push(exitTo);
              }
              resolve();
            };
            room.on(RoomEvent.Disconnected, finish);
            if (abandoned() || room.state === ConnectionState.Disconnected) finish();
          });
          const wantsMic = startMic;
          const wantsCam = startVideo;
          if (wantsMic || wantsCam) {
            const parts = [wantsMic ? "microphone" : "", wantsCam ? "camera" : ""].filter(Boolean).join(" and ");
            let allowed = mediaChoice.current;
            if (allowed === null) {
              allowed = await new Promise<boolean>((resolve) => {
                permitWait.current = resolve;
                setPermit({
                  title: `Use your ${parts}?`,
                  body: "Only for this meeting.",
                });
              });
              mediaChoice.current = allowed;
            }
            if (!abandoned() && roomRef.current === room) {
              if (allowed && wantsMic) {
                await room.localParticipant.setMicrophoneEnabled(true).then(() => setMic(true)).catch(() => setMic(false));
              } else setMic(false);
              if (allowed && wantsCam && roomRef.current === room) {
                await room.localParticipant.setCameraEnabled(true, { resolution: CAMERA.resolution }).then(() => {
                  if (roomRef.current !== room) return;
                  setCam(room.localParticipant.isCameraEnabled);
                  setTiles(readTiles(room));
                }).catch(() => setCam(false));
              } else setCam(false);
            }
          } else {
            setMic(false);
            setCam(false);
          }
          await closed;
          if (abandoned() || !meetingOpen()) return;
        } catch (error) {
          if (roomRef.current === room) roomRef.current = null;
          if (abandoned() || !meetingOpen()) return;
          if (error instanceof Error && /websocket/i.test(error.message)) shortSignal = true;
        }
      }
    }

    void openSignal();
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unlockAudio);
      document.querySelectorAll("[data-niko-audio]").forEach((element) => element.remove());
      releaseRoom(roomRef.current);
      roomRef.current = null;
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
  const localMonitor = Boolean(stageScreen?.local && monitorTrack);
  const stage = stageScreen
    ? stageScreen.local && shareHidden && !localMonitor
      ? { track: null, name: "You are sharing", speaking: false, monitor: false }
      : {
          track: localMonitor ? monitorTrack : stageScreen.screen,
          name: stageScreen.local ? "You are sharing" : `${stageScreen.name} is sharing`,
          speaking: stageScreen.speaking,
          monitor: localMonitor,
        }
    : featured?.camera
      ? { track: featured.camera, name: featured.name, speaking: featured.speaking, monitor: false }
      : null;
  const thumbs = shown.filter((tile) => tile.camera && tile.id !== (stageScreen?.id ?? featured?.id));
  const offName = others[0]?.name ?? (tiles.length === 0 ? status || "Connecting…" : localName);
  const localSpeaking = shown.some((tile) => tile.local && tile.speaking);

  function answerPermit(allowed: boolean) {
    const wait = permitWait.current;
    permitWait.current = null;
    setPermit(null);
    wait?.(allowed);
  }

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    const next = !room.localParticipant.isMicrophoneEnabled;
    await room.startAudio().catch(() => undefined);
    try {
      await room.localParticipant.setMicrophoneEnabled(next);
    } catch {
      // The microphone stays as the meeting service left it.
    }
    if (roomRef.current === room) setMic(room.localParticipant.isMicrophoneEnabled);
  }

  async function toggleCam() {
    const room = roomRef.current;
    if (!room || camLock.current) return;
    const next = !room.localParticipant.isCameraEnabled;
    camLock.current = true;
    setCam(next);
    try {
      await room.localParticipant.setCameraEnabled(next, { resolution: CAMERA.resolution });
    } catch {
      // A denied camera leaves the picture off.
    }
    camLock.current = false;
    if (roomRef.current !== room) return;
    setCam(room.localParticipant.isCameraEnabled);
    setTiles(readTiles(room));
  }

  async function moderate(identity: string, action: "mute" | "unmute" | "kick") {
    setPeopleNote("");
    const response = await fetch(`/api/rooms/${code}/moderate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, identity }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) setPeopleNote(data.error ?? "That did not go through.");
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
    if (!next) setShareHidden(false);
  }

  async function sendChat() {
    const body = draft.trim();
    if (!body) return;
    if (!socketToken) {
      setChatNote("Sign in to send a message in this room.");
      return;
    }
    setDraft("");
    setChatNote("");
    const response = await fetch(`/api/rooms/${code}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body }),
    });
    const data = (await response.json()) as RoomMessage & { error?: string };
    if (!response.ok) {
      setChatNote(data.error ?? "That message did not send.");
      return;
    }
    setChat((current) => (current.some((item) => item.id === data.id) ? current : [...current, data]));
  }

  async function leave() {
    if (!visitor) await fetch(`/api/rooms/${code}/leave`, { method: "POST" });
    dropRoom.current = true;
    releaseRoom(roomRef.current);
    router.push(exitTo);
  }

  useEffect(() => {
    if (!monitorTrack) return;
    const onEnded = () => {
      setMonitorTrack(null);
      setSharing(false);
      const room = roomRef.current;
      if (room?.localParticipant.isScreenShareEnabled) void room.localParticipant.setScreenShareEnabled(false);
    };
    monitorTrack.addEventListener("ended", onEnded);
    return () => {
      monitorTrack.removeEventListener("ended", onEnded);
      if (monitorTrack.readyState !== "ended") monitorTrack.stop();
    };
  }, [monitorTrack]);

  function publishMonitor(clean: MediaStreamTrack) {
    void (async () => {
      for (let attempt = 0; attempt < 10 && clean.readyState === "live"; attempt += 1) {
        const publication = roomRef.current?.localParticipant.getTrackPublication(Track.Source.ScreenShare);
        const local = publication?.track;
        if (local && "replaceTrack" in local && typeof local.replaceTrack === "function") {
          try {
            await local.replaceTrack(clean, true);
            return;
          } catch {
            // The screen share is still opening.
          }
        }
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
    })();
  }

  const shareLabel = screenTaken && !sharing ? "Taken" : sharing ? "Stop" : "Share";
  const roster = [...shown].sort((a, b) => Number(b.id === hostId) - Number(a.id === hostId) || a.name.localeCompare(b.name));

  return (
    <div className="fixed inset-0 z-10 grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-3 overflow-hidden bg-[#07060c] px-3 pt-3 pb-3 font-[family-name:var(--font-jakarta)] text-white md:grid-cols-[minmax(0,1fr)_240px] md:grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-center justify-between gap-3 md:col-start-1 md:row-start-1">
        <h1 className="min-w-0 truncate text-[15px] font-semibold tracking-tight sm:text-[16px]">{title}</h1>
        <p className="shrink-0 text-[15px] font-semibold tabular-nums tracking-tight text-white/90" aria-label="Time left">{timeLeft}</p>
      </header>
      <section className="relative min-h-0 overflow-hidden rounded-[18px] border border-white/20 bg-[radial-gradient(120%_90%_at_0%_0%,#8f7cff_0%,#5b45e0_42%,#1a1430_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(0,0,0,0.45),0_18px_40px_rgba(0,0,0,0.35)] md:col-start-1 md:row-start-2">
          {stage?.monitor && stage.track ? <EntireScreenStage track={stage.track} onClean={publishMonitor} /> : stage?.track ? <VideoTile track={stage.track} contain={Boolean(stageScreen)} /> : stage ? (
            <div className="grid h-full place-items-center px-6 text-center">
              <p className="text-[15px] font-semibold text-white/90">Your screen is hidden here</p>
            </div>
          ) : <CameraOff name={offName} waiting={tiles.length === 0} speaking={others[0]?.speaking ?? localSpeaking} />}
          {stage ? (
            <p className="absolute top-3 left-3 z-10 inline-flex max-w-[70%] items-center gap-2 rounded-full bg-black/40 px-2.5 py-1 text-[12px] font-semibold backdrop-blur-md">
              {stage.speaking ? <VoiceBars /> : null}
              <span className="truncate">{stage.name}</span>
            </p>
          ) : null}
          {thumbs.length > 0 ? (
            <div className="absolute bottom-[5.4rem] left-3 z-10 flex max-w-[70%] gap-2 overflow-x-auto">
              {thumbs.map((tile) => (
                <div key={tile.id} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#1d1733] shadow-lg sm:h-[4.5rem] sm:w-32 ${tile.speaking ? "ring-2 ring-[#3dcb8a]" : ""}`}>
                  {tile.camera ? <VideoTile track={tile.camera} muted={tile.local} /> : null}
                  <p className="absolute bottom-1 left-1.5 inline-flex items-center gap-1 text-[10px] font-semibold">
                    {tile.speaking ? <VoiceBars /> : null}
                    <span className="max-w-[4.5rem] truncate">{tile.name}</span>
                  </p>
                </div>
              ))}
            </div>
          ) : null}
          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
            <div className="flex items-end gap-1 rounded-[22px] border border-white/10 bg-[#120f1c]/75 px-2 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
              <RoomButton onClick={() => void toggleMic()} label={mic ? "Mute" : "Unmute"} tone={mic ? "live" : "off"}>{mic ? <MicIcon /> : <MicOffIcon />}</RoomButton>
              <RoomButton onClick={() => void toggleCam()} label="Camera" tone={cam ? "live" : "off"}>{cam ? <CameraIcon /> : <CameraOffIcon />}</RoomButton>
              <RoomButton disabled={screenTaken && !sharing} onClick={() => void toggleShare()} label={shareLabel} tone={sharing ? "accent" : "live"}><ShareIcon /></RoomButton>
              {isHost ? (
                <RoomButton
                  onClick={() => {
                    void navigator.clipboard.writeText(`${window.location.origin}/room/${code}`).then(() => {
                      setLinkCopied(true);
                      window.setTimeout(() => setLinkCopied(false), 1600);
                    });
                  }}
                  label={linkCopied ? "Copied" : "Invite"}
                  tone={linkCopied ? "good" : "live"}
                >
                  {linkCopied ? <CheckIcon /> : <LinkIcon />}
                </RoomButton>
              ) : null}
              <span className="mx-1 mb-5 hidden h-6 w-px bg-white/15 sm:block" aria-hidden="true" />
              <RoomButton onClick={() => void leave()} label="Leave" tone="leave"><LeaveIcon /></RoomButton>
            </div>
          </div>
          {permit ? (
            <div className="absolute inset-0 z-30 grid place-items-center bg-[#07060c]/50 px-6">
              <div className="w-full max-w-[22rem] rounded-[24px] bg-white px-6 py-5 text-center text-[#1c1733] shadow-[0_16px_40px_rgba(0,0,0,0.28)]">
                <p className="text-[12px] font-semibold tracking-[0.16em] text-[#6d4dff] uppercase">Niko</p>
                <h2 className="mt-2 text-[18px] font-semibold leading-snug">{permit.title}</h2>
                <p className="mt-2 text-[13px] leading-5 text-[#6f6a86]">{permit.body}</p>
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => answerPermit(false)} className="h-10 flex-1 rounded-full bg-[#f3f0fa] text-[13px] font-semibold">Not now</button>
                  <button type="button" onClick={() => answerPermit(true)} className="h-10 flex-1 rounded-full bg-[#6d4dff] text-[13px] font-semibold text-white">Allow</button>
                </div>
              </div>
            </div>
          ) : null}
      </section>
      <aside className="flex h-[min(18rem,44%)] w-full flex-col overflow-hidden rounded-[18px] border border-white/20 bg-[#100e18] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_40px_rgba(0,0,0,0.28)] md:col-start-2 md:row-start-2 md:h-auto">
        <section className="flex min-h-0 flex-1 flex-col px-3 pt-3">
          <div className="flex shrink-0 items-baseline justify-between">
            <h2 className="text-[16px] font-semibold tracking-tight text-white">Contributors</h2>
            <span className="text-[11px] font-semibold tabular-nums text-white/40">{roster.length}</span>
          </div>
          <ul className="mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pe-0.5 [scrollbar-color:#3a3458_transparent] [scrollbar-width:thin]">
            {roster.length === 0 ? <li className="px-1 py-6 text-center text-[11px] text-white/35">Waiting for contributors</li> : null}
            {roster.map((person) => {
              const host = person.id === hostId;
              return (
                <li key={person.id} className="rounded-xl px-1.5 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#2a2444] text-[10px] font-semibold text-[#d9d2ff]">
                      {initials(person.name)}
                      {person.speaking ? <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-[#3dcb8a] ring-2 ring-[#100e18]" /> : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold leading-4">{person.name}</p>
                      {host ? <p className="text-[10px] font-medium text-[#b7a8ff]">Host</p> : null}
                    </div>
                    <span className={person.micOn ? "text-white/75" : "text-white/25"} title={person.micOn ? "Microphone on" : "Microphone off"}>
                      {person.micOn ? <MicIcon small /> : <MicOffIcon small />}
                    </span>
                  </div>
                  {isHost && !person.local ? (
                    <div className="mt-1.5 flex justify-end gap-1">
                      <button type="button" onClick={() => void moderate(person.id, person.micOn ? "mute" : "unmute")} title={person.micOn ? "Mute" : "Unmute"} className="grid h-6 w-6 place-items-center rounded-lg bg-white/[0.06] text-white/80 hover:bg-white/10">
                        {person.micOn ? <MicOffIcon small /> : <MicIcon small />}
                      </button>
                      <button type="button" onClick={() => void moderate(person.id, "kick")} title="Remove from the meeting" className="grid h-6 w-6 place-items-center rounded-lg bg-[#ff4d6d]/15 text-[#ffb4c2] hover:bg-[#ff4d6d]/25">
                        <KickIcon />
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {peopleNote ? <p className="mt-1 shrink-0 px-1 text-[11px] font-medium text-[#ffb4c2]">{peopleNote}</p> : null}
        </section>
        <section className="m-2.5 shrink-0 overflow-hidden rounded-2xl border border-[#c4b6ff]/25 bg-[linear-gradient(165deg,rgba(109,77,255,0.28),rgba(18,14,32,0.92)_42%)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_24px_rgba(0,0,0,0.28)]">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[12px] font-semibold tracking-tight">Chat</h2>
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white/70">{chat.length}</span>
          </div>
          <ul ref={chatList} className="mt-2 flex h-28 flex-col gap-1 overflow-y-auto overscroll-contain pe-3 [scrollbar-color:#9b8cff_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]">
            {chat.length === 0 ? <li className="px-1 py-3 text-center text-[11px] text-white/40">Say hello to the room</li> : null}
            {[...chat].reverse().map((message) => {
              const mine = message.userId === selfId;
              return (
                <li key={message.id} className={`flex shrink-0 ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[94%] px-2 py-1 text-[11px] leading-4 shadow-[0_4px_10px_rgba(0,0,0,0.18)] ${mine ? "rounded-2xl rounded-br-md bg-[#6d4dff]" : "rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.08]"}`}>
                    <p className="truncate text-[10px] font-medium text-white/60">{mine ? "You" : message.name}</p>
                    <p className="break-words">{message.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          {chatNote ? <p className="mt-1 px-1 text-[10px] font-medium text-[#ffb4c2]">{chatNote}</p> : null}
          <form
            className="mt-2 flex items-center gap-1 rounded-full border border-white/15 bg-black/35 p-1 pl-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            onSubmit={(event) => {
              event.preventDefault();
              sendChat();
            }}
          >
            <input value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)} placeholder="Write a note" className="h-7 min-w-0 flex-1 border-0 bg-transparent text-[12px] shadow-none! ring-0 outline-none placeholder:text-white/35 selection:bg-white/15 selection:text-white focus:border-transparent! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-transparent! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!" />
            <button type="submit" disabled={!draft.trim()} aria-label="Send" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#6d4dff] text-white shadow-[0_4px_12px_rgba(109,77,255,0.45)] disabled:opacity-35">
              <SendIcon />
            </button>
          </form>
        </section>
      </aside>
      {endingNote && isHost ? (
        <button type="button" className="fixed inset-0 z-40 grid cursor-default place-items-center bg-transparent" onClick={() => setEndingNote(false)} aria-label="Dismiss the ending notice">
          <span className="pointer-events-none rounded-2xl border border-white/15 bg-[#16141f]/95 px-4 py-3 text-[14px] font-semibold shadow-[0_16px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
            3 minutes left in ending
          </span>
        </button>
      ) : null}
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
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.07.07l2.12-2.12a5 5 0 0 0-7.07-7.07L10.5 5.5" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.07-.07L4.8 13.05a5 5 0 0 0 7.07 7.07L13.5 18.5" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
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

const controlTone = {
  live: "bg-white/10 text-white",
  off: "bg-[#ff4d6d] text-white shadow-[0_8px_18px_rgba(255,77,109,0.28)]",
  accent: "bg-[#5b45e0] text-white",
  good: "bg-[#1f9d62] text-white",
  leave: "bg-[#ff4d6d]/15 text-[#ff8fa3]",
} as const;

function RoomButton({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone: keyof typeof controlTone;
  children: ReactNode;
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={label} className="flex w-14 flex-col items-center gap-1 disabled:opacity-40">
      <span className={`grid h-10 w-10 place-items-center rounded-2xl transition ${controlTone[tone]}`}>{children}</span>
      <span className="max-w-full truncate text-[10px] font-medium text-white/55">{label}</span>
    </button>
  );
}

function MicIcon({ small = false }: { small?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={small ? "h-3.5 w-3.5" : "h-[18px] w-[18px]"} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20" strokeLinecap="round" />
    </svg>
  );
}

function MicOffIcon({ small = false }: { small?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={small ? "h-3.5 w-3.5" : "h-[18px] w-[18px]"} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M15 10.2V6a3 3 0 0 0-5.7-1.3M9 10v2a3 3 0 0 0 4.6 2.5" strokeLinecap="round" />
      <path d="M6.5 11a5.5 5.5 0 0 0 8.2 4.8M12 16.5V20M5 5l14 14" strokeLinecap="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="2.5" y="6.5" width="12.5" height="11" rx="2.5" />
      <path d="M15 10.2 21 7.2v9.6l-6-3" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function CameraOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 8.2h6.2M15.2 10.4 21 7.4v9.2l-3.4-1.7M10 17.5H5a2.5 2.5 0 0 1-2.5-2.5V9" strokeLinecap="round" />
      <path d="M4.5 4.5 19.5 19.5" strokeLinecap="round" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="11" rx="2.2" />
      <path d="M8 19.5h8M12 15.5v4" strokeLinecap="round" />
    </svg>
  );
}

function LeaveIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M9 6.5V5.2A1.2 1.2 0 0 1 10.2 4h7.6A1.2 1.2 0 0 1 19 5.2v13.6a1.2 1.2 0 0 1-1.2 1.2h-7.6A1.2 1.2 0 0 1 9 18.8v-1.3" strokeLinecap="round" />
      <path d="M4.5 12h9.2M11 8.8 14.2 12 11 15.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function KickIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 7l10 10M17 7 7 17" strokeLinecap="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 12 19 5l-5.2 14-2.2-5.6z" strokeLinejoin="round" />
    </svg>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
  return letters || "?";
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

function VideoTile({ track, muted = false, contain = false }: { track: MediaStreamTrack; muted?: boolean; contain?: boolean }) {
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
  return <video ref={ref} autoPlay playsInline muted={muted} className={`absolute inset-0 h-full w-full ${contain ? "object-fill" : "object-cover"}`} />;
}

function EntireScreenStage({ track, onClean }: { track: MediaStreamTrack; onClean: (track: MediaStreamTrack) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCleanRef = useRef(onClean);
  onCleanRef.current = onClean;
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    let stop = false;
    video.srcObject = new MediaStream([track]);
    void video.play().catch(() => undefined);
    const draw = () => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!width || !height) return;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(video, 0, 0, width, height);
      const hole = monitorHole(width, height, canvas);
      if (!hole) return;
      context.fillStyle = "#1a1430";
      context.fillRect(hole.x, hole.y, hole.w, hole.h);
    };
    let frame = 0;
    const watch = () => {
      if (stop) return;
      draw();
      frame = window.requestAnimationFrame(watch);
    };
    frame = window.requestAnimationFrame(watch);
    const clean = canvas.captureStream(30).getVideoTracks()[0];
    if (clean) {
      clean.contentHint = "detail";
      onCleanRef.current(clean);
    }
    return () => {
      stop = true;
      window.cancelAnimationFrame(frame);
      clean?.stop();
      video.srcObject = null;
    };
  }, [track]);
  return (
    <>
      <video ref={videoRef} autoPlay muted playsInline className="pointer-events-none absolute h-px w-px opacity-0" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-fill" />
    </>
  );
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
  if (!track || track.readyState === "ended") return null;
  return track;
}

function entireScreen(track: MediaStreamTrack | null) {
  return track?.getSettings().displaySurface === "monitor";
}

function monitorHole(frameW: number, frameH: number, element: HTMLElement) {
  const screenW = window.screen.width;
  const screenH = window.screen.height;
  if (!screenW || !screenH || !frameW || !frameH) return null;
  const origin = window.screen as Screen & { availLeft?: number; availTop?: number };
  const borderX = Math.max(0, (window.outerWidth - window.innerWidth) / 2);
  const borderY = Math.max(0, window.outerHeight - window.innerHeight - borderX);
  const rect = element.getBoundingClientRect();
  const scaleX = frameW / screenW;
  const scaleY = frameH / screenH;
  const left = window.screenX - (origin.availLeft ?? 0) + borderX + rect.left;
  const top = window.screenY - (origin.availTop ?? 0) + borderY + rect.top;
  if (left > screenW || top > screenH || left + rect.width < 0 || top + rect.height < 0) return null;
  const pad = 48;
  const x = Math.max(0, Math.floor(left * scaleX) - pad);
  const y = Math.max(0, Math.floor(top * scaleY) - pad);
  const right = Math.min(frameW, Math.ceil((left + rect.width) * scaleX) + pad);
  const bottom = Math.min(frameH, Math.ceil((top + rect.height) * scaleY) + pad);
  if (right - x < 8 || bottom - y < 8) return null;
  return { x, y, w: right - x, h: bottom - y };
}

function readTiles(room: Room): Tile[] {
  const people: Array<LocalParticipant | RemoteParticipant> = [room.localParticipant, ...room.remoteParticipants.values()];
  return people.map((person) => ({
    id: person.identity,
    name: person.name || "Guest",
    camera: liveTrack(person, Track.Source.Camera),
    screen: liveTrack(person, Track.Source.ScreenShare),
    entire: entireScreen(liveTrack(person, Track.Source.ScreenShare)),
    speaking: person.isSpeaking,
    micOn: Boolean(person.getTrackPublication(Track.Source.Microphone) && !person.getTrackPublication(Track.Source.Microphone)?.isMuted),
    local: person === room.localParticipant,
  }));
}

function sizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
