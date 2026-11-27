import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const metadata = {
  title: "New password",
};

export default function ResetPasswordPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#efeaff]" />}>
      <ResetPassword searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  return <ResetPasswordForm token={token} />;
}
