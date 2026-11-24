"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction, type AuthState } from "@/actions/auth";
import { Banner } from "@/components/Banner";
import { inputClass, labelClass, primaryButtonClass } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <Banner tone="error">{state.error}</Banner>}

      <div className="space-y-1">
        <label htmlFor="identifier" className={labelClass}>
          Mobile number or email
        </label>
        <input
          id="identifier"
          name="identifier"
          autoComplete="username"
          placeholder="05XXXXXXXX"
          className={inputClass}
        />
        {state?.fieldErrors?.identifier?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.identifier[0]}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          className={inputClass}
        />
        {state?.fieldErrors?.password?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.password[0]}</p>
        )}
      </div>

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Logging in…" : "Log in"}
      </button>

      <p className="text-center text-sm text-neutral-500">
        Receptionists and dentists use the same login.
      </p>

      <p className="text-center text-sm">
        New patient?{" "}
        <Link href="/register" className="font-semibold underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
