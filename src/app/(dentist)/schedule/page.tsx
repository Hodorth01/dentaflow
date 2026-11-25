import { redirect } from "next/navigation";

import { DatePicker } from "@/components/DatePicker";
import { RoleNav } from "@/components/RoleNav";
import { auth } from "@/lib/auth";
import { dateISOToDb } from "@/lib/dates";
import { getPrisma } from "@/lib/prisma";
import { ISO_DATE, nextClinicDayISO, todayISO } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const prisma = getPrisma();
  const dentist = await prisma.dentist.findUnique({
    relationLoadStrategy: "join",
    where: { userId: session.user.userId },
    include: { user: { select: { fullName: true } } },
  });

  const params = await searchParams;
  const dateISO =
    params.date && ISO_DATE.test(params.date) ? params.date : nextClinicDayISO(todayISO());

  if (!dentist) {
    return (
      <div className="min-h-screen">
        <RoleNav links={[{ href: "/schedule", label: "My schedule" }]} right="Dentist" />
        <main className="mx-auto max-w-3xl px-4 py-6">
          <p className="rounded-lg border border-neutral-300 p-6 text-sm text-neutral-600">
            No dentist profile is linked to this account.
          </p>
        </main>
      </div>
    );
  }

  const rows = await prisma.appointment.findMany({
    relationLoadStrategy: "join",
    where: { dentistId: dentist.dentistId, apptDate: dateISOToDb(dateISO), status: "BOOKED" },
    include: {
      patient: { select: { fullName: true, mobile: true } },
      service: { select: { name: true } },
    },
    orderBy: { startTime: "asc" },
  });

  return (
    <div className="min-h-screen">
      <RoleNav
        links={[{ href: "/schedule", label: "My schedule" }]}
        right={`${dentist.user.fullName} · ${dentist.specialty}`}
      />

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-end gap-4">
          <h1 className="text-2xl font-bold">My schedule</h1>
          <DatePicker value={dateISO} basePath="/schedule" />
        </div>

        {rows.length === 0 ? (
          <p className="rounded-lg border border-neutral-300 p-6 text-center text-sm text-neutral-500">
            No appointments for this date.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-black text-left">
                  <th className="py-2 pr-3 font-semibold">Time</th>
                  <th className="py-2 pr-3 font-semibold">Patient</th>
                  <th className="py-2 pr-3 font-semibold">Mobile</th>
                  <th className="py-2 font-semibold">Service</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.appointmentId} className="border-b border-neutral-200">
                    <td className="py-3 pr-3">{row.startTime}</td>
                    <td className="py-3 pr-3">{row.patient.fullName}</td>
                    <td className="py-3 pr-3">{row.patient.mobile}</td>
                    <td className="py-3">{row.service.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-neutral-500">
          Shows only this dentist&apos;s booked appointments for the chosen date.
        </p>
      </main>
    </div>
  );
}
