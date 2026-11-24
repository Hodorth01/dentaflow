import { describe, expect, it } from "vitest";

import { dateISOToDb } from "@/lib/dates";

/**
 * Requires a real Postgres database. Run with:
 *   RUN_DB_TESTS=1 DATABASE_URL="postgres://..." npm test
 *
 * It proves NFR-04: two simultaneous bookings of the same dentist slot can
 * never both succeed (the partial unique index rejects one).
 */
const runDbTests = process.env.RUN_DB_TESTS === "1";

describe.skipIf(!runDbTests)("booking concurrency (NFR-04)", () => {
  it("lets only one of two concurrent bookings for the same slot succeed", async () => {
    const { createPrismaClient } = await import("@/lib/prisma");
    const prisma = createPrismaClient();
    const dateISO = "2026-12-07";
    const apptDate = dateISOToDb(dateISO);

    const dentist = await prisma.dentist.findFirst({ include: { user: true } });
    const service = await prisma.service.findFirst();
    if (!dentist || !service) throw new Error("Seed the database before running DB tests.");

    const patients = await prisma.user.findMany({ where: { role: "PATIENT" }, take: 2 });
    if (patients.length < 2) throw new Error("Need at least two patients.");

    await prisma.appointment.deleteMany({
      where: { dentistId: dentist.dentistId, apptDate, startTime: "15:00" },
    });

    const attempt = (patientId: number) =>
      prisma.appointment.create({
        data: {
          patientId,
          dentistId: dentist.dentistId,
          serviceId: service.serviceId,
          apptDate,
          startTime: "15:00",
          status: "BOOKED",
        },
      });

    const results = await Promise.allSettled([attempt(patients[0].userId), attempt(patients[1].userId)]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    await prisma.appointment.deleteMany({
      where: { dentistId: dentist.dentistId, apptDate, startTime: "15:00" },
    });
  });
});
