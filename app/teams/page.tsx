import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getOptionalUser } from "@/lib/auth";

export const metadata = {
  title: "Log in",
};

export default function TeamsPage() {
  return (
    <Suspense fallback={null}>
      <TeamsGate />
    </Suspense>
  );
}

async function TeamsGate() {
  await connection();
  const user = await getOptionalUser();
  redirect(user ? "/dashboard" : "/signin");
  return null;
}
