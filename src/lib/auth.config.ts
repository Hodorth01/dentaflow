import type { NextAuthConfig } from "next-auth";

import type { Role } from "@/generated/prisma/enums";

/**
 * Edge-safe Auth.js configuration shared by the middleware. It must not
 * import Prisma or any Node-only module.
 */
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  trustHost: true,
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.userId;
        token.role = user.role;
        token.mobile = user.mobile;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.userId = token.userId as number;
        session.user.role = token.role as Role;
        session.user.mobile = token.mobile as string;
      }
      return session;
    },
  },
} satisfies Omit<NextAuthConfig, "providers">;

export type SessionRole = Role;
