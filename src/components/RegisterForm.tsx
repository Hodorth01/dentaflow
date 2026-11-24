"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction, type AuthState } from "@/actions/auth";
import { Banner } from "@/components/Banner";
import { inputClass, labelClass, primaryButtonClass } from "@/components/ui";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(registerAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <Banner tone="error">{state.error}</Banner>}

      <div className="space-y-1">
        <label htmlFor="fullName" className={labelClass}>
          Full name
        </label>
        <input id="fullName" name="fullName" placeholder="First and last name" className={inputClass} />
        {state?.fieldErrors?.fullName?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.fullName[0]}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="mobile" className={labelClass}>
          Mobile number
        </label>
        <input id="mobile" name="mobile" placeholder="05XXXXXXXX" className={inputClass} />
        {state?.fieldErrors?.mobile?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.mobile[0]}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" placeholder="name@example.com" className={inputClass} />
        {state?.fieldErrors?.email?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.email[0]}</p>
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
          placeholder="At least 8 characters"
          className={inputClass}
        />
        {state?.fieldErrors?.password?.[0] && (
          <p className="text-xs text-red-600">{state.fieldErrors.password[0]}</p>
        )}
      </div>

      <p className="text-sm text-neutral-500">
        Booked at the clinic before? Use the same mobile number and your appointments will be linked
        to this account.
      </p>

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Creating account…" : "Create account"}
      </button>

      <p className="text-center text-sm">
        Already registered?{" "}
        <Link href="/login" className="font-semibold underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
