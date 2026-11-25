import { redirect } from "next/navigation";

import { BookForm } from "@/components/BookForm";
import { RoleNav } from "@/components/RoleNav";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { nextClinicDayISO, todayISO } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function BookPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const prisma = getPrisma();
  const [dentists, services] = await Promise.all([
    prisma.dentist.findMany({
      relationLoadStrategy: "join",
      include: { user: { select: { fullName: true } } },
      orderBy: { dentistId: "asc" },
    }),
    prisma.service.findMany({ orderBy: { serviceId: "asc" } }),
  ]);

  const dentistOptions = dentists.map((dentist) => ({
    id: dentist.dentistId,
    name: dentist.user.fullName,
    detail: dentist.specialty,
  }));
  const serviceOptions = services.map((service) => ({ id: service.serviceId, name: service.name }));

  return (
    <div className="min-h-screen">
      <RoleNav links={[{ href: "/appointments", label: "My appointments" }]} right="Patient" />

      <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <h1 className="text-2xl font-bold">Book appointment</h1>
        <BookForm
          dentists={dentistOptions}
          services={serviceOptions}
          todayISO={nextClinicDayISO(todayISO())}
        />
      </main>
    </div>
  );
}
