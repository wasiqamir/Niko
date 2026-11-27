"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import toast from "react-hot-toast";
import { requestPasswordReset } from "@/app/actions/auth";
import { AuthThemePage, useAuthDark } from "@/components/auth-theme-page";
import { type AuthState } from "@/lib/validators";

const FILL = "Please fill this to proceeds.";
const quiet =
  "outline-none focus:border-[#6d4dff]! focus:shadow-none! focus:ring-0! focus:outline-none! focus-visible:border-[#6d4dff]! focus-visible:shadow-none! focus-visible:ring-0! focus-visible:outline-none!";

export function ForgotPasswordForm({ email, sent }: { email?: string; sent?: boolean }) {
  return (
    <AuthThemePage>
      <ForgotBody email={email} sent={sent} />
    </AuthThemePage>
  );
}

function ForgotBody({ email, sent }: { email?: string; sent?: boolean }) {
  const dark = useAuthDark();
  const [state, action] = useActionState(requestPasswordReset, {} as AuthState);
  const [value, setValue] = useState(email ?? "");
  const [gap, setGap] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("niko-reset-email");
    setValue((current) => current || saved || email || "");
    setReady(true);
  }, [email]);

  useEffect(() => {
    if (!ready) return;
    window.sessionStorage.setItem("niko-reset-email", value);
  }, [ready, value]);

  useEffect(() => {
    if (sent) toast.success("If that email has an account, the reset link is on its way.");
  }, [sent]);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state.error]);

  function blockEmpty(event: FormEvent<HTMLFormElement>) {
    if (value.trim()) {
      setGap(false);
      return;
    }
    event.preventDefault();
    setGap(true);
    toast.error(FILL);
  }

  return (
    <>
      <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">Password</p>
      <h1 className="mt-3 text-[1.8rem] font-extrabold leading-tight tracking-[-0.03em] sm:text-[2.1rem]">Forgot your password</h1>
      <p className={`mt-3 text-[15px] leading-7 ${dark ? "text-[#c8c2de]" : "text-[#6f6a8d]"}`}>Enter the email on your account. Niko sends a link that lets you choose a new password. The link expires in one hour.</p>
      <form action={action} noValidate onSubmit={blockEmpty} className="mt-6">
        <label htmlFor="reset-email" className="text-[13px] font-bold">
          Email address
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoComplete="email"
          placeholder="you@email.com"
          suppressHydrationWarning
          className={`mt-2 h-12 w-full rounded-xl border px-3 text-[14px] ${quiet} ${dark ? "border-[#3a3260] bg-[#16122b] text-white placeholder:text-[#8d87ab]" : "border-[#ece7f6] bg-white"}`}
        />
        {gap ? <p className="mt-2 text-[13px] font-semibold text-[#c24141]">{FILL}</p> : null}
        {state.error ? <p className="mt-2 text-[13px] font-semibold text-[#c24141]">{state.error}</p> : null}
        <SendButton />
      </form>
      <p className={`mt-5 text-center text-[14px] ${dark ? "text-[#c8c2de]" : "text-[#6f6a8d]"}`}>
        Remember it?{" "}
        <Link href="/signin" className="font-bold text-[#6d4dff]">
          Sign in
        </Link>
      </p>
    </>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#667bff] to-[#7a4dff] text-[14px] font-bold text-white disabled:opacity-60">
      {pending ? "Sending…" : "Send reset email"}
    </button>
  );
}
