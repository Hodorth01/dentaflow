import Link from "next/link";
import { redirect } from "next/navigation";

import { Banner } from "@/components/Banner";
import { CancelButton } from "@/components/CancelButton";
import { DatePicker } from "@/components/DatePicker";
import { RoleNav } from "@/components/RoleNav";
import { auth } from "@/lib/auth";
import { dateISOToDb, dbDateToISO } from "@/lib/dates";
import { getPrisma } from "@/lib/prisma";
import { ISO_DATE, isPast, nextClinicDayISO, todayISO } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function ReceptionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; booked?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const dateISO =
    params.date && ISO_DATE.test(params.date) ? params.date : nextClinicDayISO(todayISO());

  const prisma = getPrisma();
  const rows = await prisma.appointment.findMany({
    relationLoadStrategy: "join",
    where: { apptDate: dateISOToDb(dateISO) },
    include: {
      patient: { select: { fullName: true, mobile: true } },
      dentist: { include: { user: { select: { fullName: true } } } },
      service: { select: { name: true } },
    },
    orderBy: [{ dentistId: "asc" }, { startTime: "asc" }],
  });

  const groups = new Map<number, { name: string; rows: typeof rows }>();
  for (const row of rows) {
    const group = groups.get(row.dentistId);
    if (group) {
      group.rows.push(row);
    } else {
      groups.set(row.dentistId, { name: row.dentist.user.fullName, rows: [row] });
    }
  }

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
        {params.booked === "1" && <Banner>Appointment booked.</Banner>}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-2xl font-bold">Appointments by date</h1>
          <div className="flex items-end gap-3">
            <DatePicker value={dateISO} basePath="/reception" />
            <Link
              href="/reception/new"
              className="rounded-md bg-black px-4 py-2 text-sm font-semibold text-white"
            >
              New booking
            </Link>
          </div>
        </div>

        {groups.size === 0 ? (
          <p className="rounded-lg border border-neutral-300 p-6 text-center text-sm text-neutral-500">
            No appointments for this date.
          </p>
        ) : (
          <div className="space-y-8">
            {[...groups.entries()].map(([dentistId, group]) => (
              <section key={dentistId}>
                <h2 className="mb-2 text-lg font-semibold">{group.name}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-black text-left">
                        <th className="py-2 pr-3 font-semibold">Time</th>
                        <th className="py-2 pr-3 font-semibold">Patient</th>
                        <th className="py-2 pr-3 font-semibold">Mobile</th>
                        <th className="py-2 pr-3 font-semibold">Service</th>
                        <th className="py-2 pr-3 font-semibold">Status</th>
                        <th className="py-2 font-semibold"> </th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => {
                        const upcoming = !isPast(dbDateToISO(row.apptDate), row.startTime);
                        return (
                          <tr key={row.appointmentId} className="border-b border-neutral-200">
                            <td className="py-3 pr-3">{row.startTime}</td>
                            <td className="py-3 pr-3">{row.patient.fullName}</td>
                            <td className="py-3 pr-3">{row.patient.mobile}</td>
                            <td className="py-3 pr-3">{row.service.name}</td>
                            <td className="py-3 pr-3">
                              {row.status === "BOOKED" ? "Booked" : "Cancelled"}
                            </td>
                            <td className="py-3">
                              {row.status === "BOOKED" && upcoming ? (
                                <CancelButton appointmentId={row.appointmentId} />
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
