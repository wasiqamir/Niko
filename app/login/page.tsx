import { Suspense } from "react";
import { DualAuth } from "@/components/dual-auth";

export const metadata = {
  title: "Log in",
};

export default function LoginPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#efeaff]" />}>
      <LoginLoader searchParams={props.searchParams} />
    </Suspense>
  );
}

async function LoginLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath =
    typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("://")
      ? next
      : undefined;

  return <DualAuth nextPath={nextPath} />;
}
