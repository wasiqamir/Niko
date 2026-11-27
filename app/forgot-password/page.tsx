import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata = {
  title: "Forgot password",
};

export default function ForgotPasswordPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#efeaff]" />}>
      <ForgotPassword searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ForgotPassword({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  const sent = (Array.isArray(params.sent) ? params.sent[0] : params.sent) === "1";

  return <ForgotPasswordForm email={email?.trim().toLowerCase()} sent={sent} />;
}
