import { Suspense } from "react";
import { redirect } from "next/navigation";

export default function LoginPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={null}>
      <SendToSignIn searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SendToSignIn({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
  }
  const suffix = query.toString();
  redirect(suffix ? `/signin?${suffix}` : "/signin");
  return null;
}
