import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { getPrisma } from "./prisma";
import { authConfig } from "./auth.config";
import { loginSchema } from "./validation";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "Mobile number or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const identifier = parsed.data.identifier;
        const prisma = getPrisma();
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ mobile: identifier }, { email: identifier.toLowerCase() }],
          },
        });

        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: String(user.userId),
          userId: user.userId,
          name: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
        };
      },
    }),
  ],
});
