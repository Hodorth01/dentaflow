import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/routes";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  redirect(ROLE_HOME[session.user.role]);
}
