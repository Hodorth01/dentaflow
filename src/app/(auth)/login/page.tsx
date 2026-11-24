import { redirect } from "next/navigation";

import { LoginForm } from "@/components/LoginForm";
import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/routes";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect(ROLE_HOME[session.user.role]);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Dentaflow</h1>
        <p className="text-sm text-neutral-500">Book your dental appointment online</p>
      </div>

      <h2 className="text-2xl font-bold">Log in</h2>

      <LoginForm />
    </div>
  );
}
