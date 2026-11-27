"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import toast from "react-hot-toast";
import { resetPassword } from "@/app/actions/auth";
import { AuthThemePage, useAuthDark } from "@/components/auth-theme-page";
import { useOpenWorkspace } from "@/components/workspace-cache";
import { firstError, type AuthState } from "@/lib/validators";

const FILL = "Please fill this to proceeds.";
const quiet =
  "outline-none focus:border-[#6d4dff]! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-[#6d4dff]! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!";

export function ResetPasswordForm({ token }: { token?: string }) {
  return (
    <AuthThemePage>
      <ResetBody token={token} />
    </AuthThemePage>
  );
}

function ResetBody({ token }: { token?: string }) {
  const dark = useAuthDark();
  const [state, action] = useActionState(resetPassword, {} as AuthState);
  useOpenWorkspace(state);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [gap, setGap] = useState("");
  const muted = dark ? "text-[#c8c2de]" : "text-[#6f6a8d]";
  const field = `mt-2 h-12 w-full rounded-xl border px-3 text-[14px] ${quiet} ${dark ? "border-[#3a3260] bg-[#16122b] text-white" : "border-[#ece7f6] bg-white"}`;

  useEffect(() => {
    const message = state.error || firstError(state.fieldErrors?.password) || firstError(state.fieldErrors?.confirmPassword);
    if (message) toast.error(message);
  }, [state.error, state.fieldErrors]);

  function blockEmpty(event: FormEvent<HTMLFormElement>) {
    if (!token) return;
    if (!password.trim()) {
      event.preventDefault();
      setGap("password");
      toast.error(FILL);
      return;
    }
    if (password.length < 8) {
      event.preventDefault();
      setGap("password");
      toast.error("Use at least 8 characters.");
      return;
    }
    if (!confirm.trim() || confirm !== password) {
      event.preventDefault();
      setGap("confirm");
      toast.error(confirm.trim() ? "Passwords do not match." : FILL);
    }
  }

  return (
    <>
      <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">Password</p>
      <h1 className="mt-3 text-[1.8rem] font-extrabold leading-tight tracking-[-0.03em] sm:text-[2.1rem]">Choose a new password</h1>
      <p className={`mt-3 text-[15px] leading-7 ${muted}`}>This page opens from the email link. Your password changes after you save it.</p>
      {token ? (
        <form action={action} noValidate onSubmit={blockEmpty} className="mt-6 space-y-4">
          <input type="hidden" name="token" value={token} />
          <label className="block text-[13px] font-bold">
            New password
            <input name="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className={field} />
            {gap === "password" ? <span className="mt-1 block text-[13px] font-semibold text-[#c24141]">{password.length > 0 && password.length < 8 ? "Use at least 8 characters." : FILL}</span> : null}
          </label>
          <label className="block text-[13px] font-bold">
            Confirm password
            <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(event) => setConfirm(event.target.value)} className={field} />
            {gap === "confirm" ? <span className="mt-1 block text-[13px] font-semibold text-[#c24141]">{confirm.trim() ? "Passwords do not match." : FILL}</span> : null}
          </label>
          <SaveButton />
        </form>
      ) : (
        <p className={`mt-6 text-[15px] leading-7 ${muted}`}>This link is missing its reset code.</p>
      )}
      <p className={`mt-5 text-center text-[14px] ${muted}`}>
        Need another link?{" "}
        <Link href="/forgot-password" className="font-bold text-[#6d4dff]">Send it again</Link>
      </p>
    </>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#667bff] to-[#7a4dff] text-[14px] font-bold text-white disabled:opacity-60">
      {pending ? "Saving…" : "Save new password"}
    </button>
  );
}
