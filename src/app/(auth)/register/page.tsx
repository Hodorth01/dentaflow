import { RegisterForm } from "@/components/RegisterForm";
import { auth } from "@/lib/auth";

export default async function RegisterPage() {
  const session = await auth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Create account</h1>

      {session?.user && (
        <p className="rounded-md border border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
          You are signed in as {session.user.name}. Creating a new account will sign you in as the
          new user.
        </p>
      )}

      <RegisterForm />
    </div>
  );
}
