import type { DefaultSession } from "next-auth";

import type { Role } from "@prisma/client";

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
