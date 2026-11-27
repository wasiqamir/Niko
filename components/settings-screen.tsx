"use client";

import { useActionState } from "react";
import { changePassword, logout } from "@/app/actions/auth";
import { clearWorkspace } from "@/components/workspace-cache";
import { useDashDark } from "@/components/app-shell";
import { ToastWatch } from "@/components/toast-watch";
import { DashHero } from "@/components/dash-hero";
import type { DashProfile } from "@/lib/dashboard-types";

export function SettingsScreen({ profile }: { profile: DashProfile }) {
  const dark = useDashDark();
  const card = dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1c1733]";
  const muted = dark ? "text-[#c8c2de]" : "text-[#8a84a8]";
  const field = `h-11 w-full rounded-2xl border px-3 text-[13.5px] outline-none focus-visible:border-[#6d4dff]! focus-visible:shadow-none! ${dark ? "border-[#3a3260] bg-[#1b1633] text-[#f6f3ff]" : "border-[#ece7f5] bg-white text-[#1c1733]"}`;
  return (
          <main className="space-y-4 px-4 pb-8 sm:px-6">
            <DashHero name={profile.name} />
            <section className="grid gap-3 lg:grid-cols-2">
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                <h2 className="text-[15px] font-extrabold">Your account</h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Detail label="Name" value={profile.name} muted={muted} />
                  <Detail label="Email" value={profile.email} muted={muted} />
                  <Detail label="Account" value={profile.accountType} muted={muted} />
                  <Detail label="Member since" value={profile.joined} muted={muted} />
                  <Detail label="Email status" value={profile.verified ? "Verified" : "Not verified"} muted={muted} />
                  <Detail label="Time zone" value="Pakistan time (PKT)" muted={muted} />
                </dl>
              </article>
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                <h2 className="text-[15px] font-extrabold">Reset password</h2>
                <p className={`mt-1 text-[13px] ${muted}`}>Use your current password, then choose a new one with at least 8 characters.</p>
                <PasswordForm field={field} muted={muted} />
              </article>
            </section>
            <section className="grid gap-3 lg:grid-cols-2">
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                <h2 className="text-[15px] font-extrabold">Meeting details</h2>
                <ul className={`mt-3 space-y-2 text-[13.5px] ${muted}`}>
                  <li>Each room lasts 15 minutes.</li>
                  <li>A host room holds up to 8 people, including you.</li>
                  <li>Guests can join with their name. A Niko account is not required for them.</li>
                  <li>Times on this account follow Pakistan time.</li>
                </ul>
              </article>
              <article className={`rounded-[24px] p-4 shadow-sm sm:p-5 ${card}`}>
                <h2 className="text-[15px] font-extrabold">Session</h2>
                <p className={`mt-1 text-[13px] ${muted}`}>Log out on this browser when you are done. Your meetings stay on the account.</p>
                <form action={logout} className="mt-4" onSubmit={() => { window.sessionStorage.removeItem("niko-stay"); clearWorkspace(); }}>
                  <button type="submit" className="inline-flex h-10 items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white">Log out</button>
                </form>
              </article>
            </section>
          </main>
  );
}

function Detail({ label, value, muted }: { label: string; value: string; muted: string }) {
  return (
    <div className="min-w-0">
      <dt className={`text-[11px] font-bold tracking-wide uppercase ${muted}`}>{label}</dt>
      <dd className="mt-1 truncate text-[14px] font-bold">{value}</dd>
    </div>
  );
}

function PasswordForm({ field, muted }: { field: string; muted: string }) {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="mt-4 grid gap-3">
      <label className="grid gap-1">
        <span className={`text-[12px] font-bold ${muted}`}>Current password</span>
        <input name="currentPassword" type="password" autoComplete="current-password" required className={field} />
      </label>
      <label className="grid gap-1">
        <span className={`text-[12px] font-bold ${muted}`}>New password</span>
        <input name="password" type="password" autoComplete="new-password" required className={field} />
        {state?.fieldErrors?.password?.[0] ? <span className="text-[12px] font-semibold text-[#e23b5a]">{state.fieldErrors.password[0]}</span> : null}
      </label>
      <label className="grid gap-1">
        <span className={`text-[12px] font-bold ${muted}`}>Confirm new password</span>
        <input name="confirmPassword" type="password" autoComplete="new-password" required className={field} />
        {state?.fieldErrors?.confirmPassword?.[0] ? <span className="text-[12px] font-semibold text-[#e23b5a]">{state.fieldErrors.confirmPassword[0]}</span> : null}
      </label>
      <ToastWatch message={state?.error} />
      <ToastWatch message={state?.ok ? "Password updated." : null} tone="success" />
      {state?.error ? <p className="text-[13px] font-semibold text-[#e23b5a]">{state.error}</p> : null}
      {state?.ok ? <p className="text-[13px] font-bold text-[#1f9d62]">Password updated.</p> : null}
      <button type="submit" disabled={pending} className="mt-1 inline-flex h-10 w-fit items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white disabled:opacity-60">
        {pending ? "Saving…" : "Update password"}
      </button>
    </form>
  );
}
