import { redirect } from "next/navigation";

import { RoleNav } from "@/components/RoleNav";
import { WalkInForm } from "@/components/WalkInForm";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { nextClinicDayISO, todayISO } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function NewBookingPage() {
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
      <RoleNav
        links={[
          { href: "/reception", label: "Appointments by date" },
          { href: "/reception/new", label: "New booking" },
        ]}
        right="Reception"
      />

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <h1 className="text-2xl font-bold">New booking</h1>
        <WalkInForm
          dentists={dentistOptions}
          services={serviceOptions}
          todayISO={nextClinicDayISO(todayISO())}
        />
      </main>
    </div>
  );
}
