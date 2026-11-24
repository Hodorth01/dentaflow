import type { DefaultSession } from "next-auth";

import type { Role } from "@/generated/prisma/enums";

declare module "next-auth" {
  interface Session {
    user: {
      userId: number;
      role: Role;
      mobile: string;
    } & DefaultSession["user"];
  }

  interface User {
    userId: number;
    role: Role;
    mobile: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: number;
    role: Role;
    mobile: string;
  }
}
