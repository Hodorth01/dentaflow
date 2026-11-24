import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/RegisterForm";
import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/routes";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect(ROLE_HOME[session.user.role]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Create account</h1>
      <RegisterForm />
    </div>
  );
}
