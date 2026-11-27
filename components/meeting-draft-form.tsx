"use client";

import { useActionState } from "react";
import { createHostMeeting, createIndividualMeeting, type RoomFormState } from "@/app/actions/rooms";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";

export function MeetingDraftForm({ kind }: { kind: "individual" | "host" }) {
  const action = kind === "individual" ? createIndividualMeeting : createHostMeeting;
  const [state, formAction, pending] = useActionState(action, {} as RoomFormState);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      {kind === "individual" ? (
        <TextField id="individual-email" label="Host email" name="hostEmail" type="email" autoComplete="email" required />
      ) : (
        <TextField id="host-title" label="Title" name="title" type="text" minLength={2} maxLength={80} required />
      )}
      <TextField id={`${kind}-date`} label="Day" name="date" type="date" required />
      <TextField id={`${kind}-start`} label="Start" name="startTime" type="time" required />
      {kind === "host" ? (
        <TextField id="host-capacity" label="People, including you" name="capacity" type="number" min={1} max={8} defaultValue={8} required />
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center rounded-full bg-forest px-5 text-sm font-medium text-background shadow-sm transition hover:-translate-y-0.5 hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Saving…" : "Continue"}
      </button>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
    </form>
  );
}
