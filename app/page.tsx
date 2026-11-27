import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { LandingPage } from "@/components/landing-page";
import { getOptionalUser } from "@/lib/auth";

export const metadata: Metadata = {
  description:
    "Plan, meet, and achieve with Niko. Schedule meetings, host video calls, and stay connected in one place.",
};

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f4ff]" />}>
      <PublicHome />
    </Suspense>
  );
}

async function PublicHome() {
  await connection();
  const user = await getOptionalUser();
  return <LandingPage signedIn={Boolean(user)} />;
}
