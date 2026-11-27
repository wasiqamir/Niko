"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup } from "@/app/actions/auth";
import { firstError, type AuthState } from "@/lib/validators";
import { Notice } from "@/components/notice";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";

const initialState: AuthState = {};

export function SignupForm() {
  const [state, action] = useActionState(signup, initialState);

  return (
    <form action={action} className="flex flex-col gap-5">
      <TextField
        label="Name"
        name="name"
        autoComplete="name"
        required
        error={firstError(state.fieldErrors?.name)}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={firstError(state.fieldErrors?.email)}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        error={firstError(state.fieldErrors?.password)}
      />
      <TextField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        error={firstError(state.fieldErrors?.confirmPassword)}
      />

      {state.error ? <Notice tone="error">{state.error}</Notice> : null}

      <SubmitButton pendingLabel="Creating account…">Create free account</SubmitButton>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/signin" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}
