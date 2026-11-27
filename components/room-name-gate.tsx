"use client";

import { useState } from "react";
import { joinOpenRoomByName, type GuestJoinResult } from "@/app/actions/rooms";
import { LiveRoom } from "@/components/meeting-room";
import { ToastWatch } from "@/components/toast-watch";

type JoinedRoom = Extract<GuestJoinResult, { livekitToken: string }>;

export function RoomNameGate({ code, title }: { code: string; title: string }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [room, setRoom] = useState<JoinedRoom | null>(null);

  if (room) {
    return (
      <LiveRoom
        code={room.code}
        title={room.title}
        endsAt={room.endsAt}
        livekitUrl={room.livekitUrl}
        livekitToken={room.livekitToken}
        socketUrl=""
        socketToken=""
        messages={[]}
        files={[]}
        selfId={room.selfId}
        hostId={room.hostId}
        exitTo="/"
        visitor
        displayName={name.trim()}
        startVideo={room.startVideo}
        startMic={room.startMic}
      />
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#141027] px-4 font-[family-name:var(--font-jakarta)]">
      <form
        className="w-full max-w-sm rounded-[28px] bg-white p-6 text-[#1c1733] shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
        onSubmit={(event) => {
          event.preventDefault();
          const typed = name.trim();
          if (!typed) {
            setError("Enter your name.");
            return;
          }
          const key = `niko-guest:${code}`;
          const stored = window.sessionStorage.getItem(key);
          const identity = stored && /^guest_[0-9a-f-]{36}$/i.test(stored) ? stored : `guest_${crypto.randomUUID()}`;
          window.sessionStorage.setItem(key, identity);
          setPending(true);
          setError("");
          void joinOpenRoomByName(code, typed, identity).then((result) => {
            setPending(false);
            if ("error" in result) {
              setError(result.error);
              return;
            }
            setRoom(result);
          });
        }}
      >
        <p className="text-[13px] font-extrabold tracking-tight text-[#6d4dff]">Niko</p>
        <h1 className="mt-2 text-[1.45rem] font-extrabold tracking-tight">Enter your name</h1>
        <p className="mt-1 text-[13px] leading-5 text-[#6f6a86]">You’ll join {title} with this name.</p>
        <input
          autoFocus
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
          className="mt-4 h-12 w-full rounded-2xl border border-[#ece7f5] px-3 text-[14px] outline-none placeholder:text-[#b7b0cc]"
        />
        <ToastWatch message={error} />
        {error ? <p className="mt-2 text-[12.5px] font-semibold text-[#c2415b]">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#6d4dff] text-[14px] font-extrabold text-white disabled:opacity-60"
        >
          {pending ? "Joining…" : "Enter"}
        </button>
      </form>
    </div>
  );
}
