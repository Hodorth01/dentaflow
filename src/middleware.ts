import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import type { Role } from "@/generated/prisma/enums";
import { authConfig } from "@/lib/auth.config";
import { ROLE_HOME } from "@/lib/routes";

const { auth } = NextAuth({ ...authConfig, providers: [] });

const PROTECTED: { prefix: string; role: Role }[] = [
  { prefix: "/appointments", role: "PATIENT" },
  { prefix: "/book", role: "PATIENT" },
  { prefix: "/reception", role: "RECEPTIONIST" },
  { prefix: "/schedule", role: "DENTIST" },
];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const rule = PROTECTED.find(({ prefix }) => path === prefix || path.startsWith(`${prefix}/`));

  if (!rule) return NextResponse.next();

  if (!req.auth?.user) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("next", path);
    return NextResponse.redirect(loginUrl);
  }

  if (req.auth.user.role !== rule.role) {
    return NextResponse.redirect(new URL(ROLE_HOME[req.auth.user.role], nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/appointments/:path*", "/book/:path*", "/reception/:path*", "/schedule/:path*"],
};
