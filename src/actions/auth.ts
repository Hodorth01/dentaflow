"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";

import { signIn, signOut } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { loginSchema, registerSchema, toFieldErrors, type FieldErrors } from "@/lib/validation";

export type AuthState = { error?: string; fieldErrors?: FieldErrors } | undefined;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "P2002";
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Please check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirectTo: "/",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Wrong mobile number/email or password." };
    }
    throw error;
  }

  return undefined;
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    mobile: formData.get("mobile"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Please check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { fullName, mobile, email, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 10);
  const prisma = getPrisma();

  const existing = await prisma.user.findUnique({ where: { mobile } });

  if (existing?.passwordHash) {
    return {
      error: "This mobile number is already registered.",
      fieldErrors: { mobile: ["This mobile number is already registered."] },
    };
  }

  try {
    if (existing) {
      // BR-06: a walk-in patient registering online keeps their appointments.
      await prisma.user.update({
        where: { userId: existing.userId },
        data: { email, passwordHash },
      });
    } else {
      await prisma.user.create({
        data: { fullName, mobile, email, passwordHash, role: "PATIENT" },
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        error: "This email address is already registered.",
        fieldErrors: { email: ["This email address is already registered."] },
      };
    }
    throw error;
  }

  try {
    // Clear any existing session so registering always signs in the new account.
    await signOut({ redirect: false });
    await signIn("credentials", { identifier: mobile, password, redirectTo: "/appointments" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created. Please log in." };
    }
    throw error;
  }

  return undefined;
}

export async function logoutAction(_formData?: FormData): Promise<void> {
  void _formData;
  await signOut({ redirectTo: "/login" });
}
