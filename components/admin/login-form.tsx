"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, LogIn } from "lucide-react";
import { loginAction, type LoginState } from "@/app/admin/login/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lawn-700 px-4 py-3 text-[0.9rem] font-bold text-white shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogIn className="size-4" />
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-2">
        <span className="text-[0.8rem] font-semibold text-ink-soft">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          className="h-11 w-full rounded-xl border border-linestrong bg-white px-3.5 text-[0.92rem] text-ink outline-none transition focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100"
        />
      </label>
      <label className="grid gap-2">
        <span className="text-[0.8rem] font-semibold text-ink-soft">Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          className="h-11 w-full rounded-xl border border-linestrong bg-white px-3.5 text-[0.92rem] text-ink outline-none transition focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100"
        />
      </label>
      {state.error ? (
        <p className="inline-flex items-center gap-2 rounded-xl border border-danger/20 bg-danger-bg px-3 py-2 text-[0.8rem] font-semibold text-danger">
          <AlertCircle className="size-4 shrink-0" />
          {state.error}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
