import Link from "next/link";
import { redirect } from "next/navigation";

import { Banner } from "@/components/Banner";
import { CancelButton } from "@/components/CancelButton";
import { RoleNav } from "@/components/RoleNav";
import { auth } from "@/lib/auth";
import { dbDateToISO } from "@/lib/dates";
import { getPrisma } from "@/lib/prisma";
import { formatDateLong, isPast } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function MyAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ booked?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const prisma = getPrisma();

  const rows = await prisma.appointment.findMany({
    relationLoadStrategy: "join",
    where: { patientId: session.user.userId, status: "BOOKED" },
    include: {
      dentist: { include: { user: { select: { fullName: true } } } },
      service: { select: { name: true } },
    },
    orderBy: [{ apptDate: "asc" }, { startTime: "asc" }],
  });

  const upcoming = rows.filter((row) => !isPast(dbDateToISO(row.apptDate), row.startTime));

  return (
    <div className="min-h-screen">
      <RoleNav links={[{ href: "/appointments", label: "My appointments" }]} right="Patient" />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {params.booked === "1" && <Banner>Appointment booked.</Banner>}

        <h1 className="text-2xl font-bold">My appointments</h1>

        <Link
          href="/book"
          className="block w-full rounded-md bg-black px-4 py-3 text-center text-sm font-semibold text-white"
        >
          Book appointment
        </Link>

        {upcoming.length === 0 ? (
          <p className="rounded-lg border border-neutral-300 p-6 text-center text-sm text-neutral-500">
            You have no upcoming appointments.
          </p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((row) => (
              <li
                key={row.appointmentId}
                className="flex flex-col gap-3 rounded-lg border border-neutral-300 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold">{formatDateLong(dbDateToISO(row.apptDate))}</p>
                  <p className="text-sm text-neutral-600">
                    {row.startTime} · {row.dentist.user.fullName} · {row.service.name}
                  </p>
                </div>
                <CancelButton appointmentId={row.appointmentId} />
              </li>
            ))}
          </ul>
        )}

        <p className="text-xs text-neutral-500">Cancel frees the time for other patients.</p>
      </main>
    </div>
  );
}
