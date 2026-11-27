import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateMeetingPage } from "@/components/create-meeting-screen";
import { getCurrentUser } from "@/lib/auth";
import { zonedParts } from "@/lib/time";

export const metadata: Metadata = {
  title: "Create a Meeting",
  description: "Plan a 40-minute meeting. Host a room for up to eight people, or book one host.",
};

export default function MeetingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f6f4fc]" />}>
      <CreatePage />
    </Suspense>
  );
}

async function CreatePage() {
  const user = await getCurrentUser();
  const soon = zonedParts(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const date = `${soon.year}-${String(soon.month).padStart(2, "0")}-${String(soon.day).padStart(2, "0")}`;

  return <CreateMeetingPage name={user.name} email={user.email} defaultDate={date} />;
}
