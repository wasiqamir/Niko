"use client";

import { useState } from "react";
import { ToastWatch } from "@/components/toast-watch";

export function RecordingPlay({ code, label = "Play" }: { code: string; label?: string }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");

  async function play() {
    const response = await fetch(`/api/rooms/${code}/recording`);
    const data = (await response.json()) as { url?: string; error?: string; status?: string };
    if (!response.ok || !data.url) {
      setNote(data.error ?? (data.status === "finishing" ? "The recording is still saving." : "That recording is not ready."));
      return;
    }
    setNote("");
    setUrl(data.url);
  }

  if (url) {
    return <video src={url} controls autoPlay className="mt-3 aspect-video w-full rounded-2xl bg-black" />;
  }

  return (
    <div>
      <button type="button" onClick={() => void play()} className="inline-flex h-8 items-center rounded-full bg-[#6d4dff] px-3 text-[12px] font-bold text-white">
        {label}
      </button>
      <ToastWatch message={note} />
      {note ? <p className="mt-2 text-[12px] text-[#9b2550]">{note}</p> : null}
    </div>
  );
}
