"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { dateISOToDb, dbDateToISO } from "@/lib/dates";
import { isUniqueViolation } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { freeSlots, isClinicDay, isPast, isValidSlot } from "@/lib/slots";
import { bookSchema, walkInSchema } from "@/lib/validation";

export type ActionResult = { ok: true } | { ok: false; error: string };

class SlotTakenError extends Error {}
class PatientBusyError extends Error {}

function validateWhen(dateISO: string, startTime: string): string | null {
  if (!isClinicDay(dateISO)) return "The clinic is closed on Fridays and Saturdays.";
  if (!isValidSlot(startTime)) return "Choose a valid 30-minute time slot.";
  if (isPast(dateISO, startTime)) return "Appointments cannot be booked in the past.";
  return null;
}

async function createAppointment(
  patientId: number,
  dentistId: number,
  serviceId: number,
  dateISO: string,
  startTime: string,
): Promise<string | null> {
  const apptDate = dateISOToDb(dateISO);
  const prisma = getPrisma();

  try {
    await prisma.$transaction(async (tx) => {
      const dentistConflict = await tx.appointment.findFirst({
        where: { dentistId, apptDate, startTime, status: "BOOKED" },
        select: { appointmentId: true },
      });
      if (dentistConflict) throw new SlotTakenError();

      const patientConflict = await tx.appointment.findFirst({
        where: { patientId, apptDate, startTime, status: "BOOKED" },
        select: { appointmentId: true },
      });
      if (patientConflict) throw new PatientBusyError();

      await tx.appointment.create({
        data: { patientId, dentistId, serviceId, apptDate, startTime, status: "BOOKED" },
      });
    });
  } catch (error) {
    if (error instanceof SlotTakenError) return "This time is no longer free.";
    if (error instanceof PatientBusyError) return "The patient already has an appointment at this time.";
    if (isUniqueViolation(error)) return "This time is no longer free.";
    throw error;
  }

  return null;
}

export async function getFreeSlotsAction(input: {
  dentistId: number;
  dateISO: string;
}): Promise<{ slots: string[]; error?: string }> {
  const dentistId = Number(input.dentistId);
  const dateISO = String(input.dateISO);

  if (!Number.isInteger(dentistId) || dentistId <= 0) return { slots: [], error: "Choose a dentist." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { slots: [], error: "Choose a date." };
  if (!isClinicDay(dateISO)) return { slots: [], error: "The clinic is closed on Fridays and Saturdays." };

  const prisma = getPrisma();
  const booked = await prisma.appointment.findMany({
    where: { dentistId, apptDate: dateISOToDb(dateISO), status: "BOOKED" },
    select: { startTime: true },
  });

  const slots = freeSlots(booked.map((row) => row.startTime)).filter((label) => !isPast(dateISO, label));
  return { slots };
}

export async function bookAppointmentAction(input: {
  dentistId: number;
  serviceId: number;
  dateISO: string;
  startTime: string;
}): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Please log in." };
  if (session.user.role !== "PATIENT") return { ok: false, error: "Only patients can book here." };

  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a dentist, service, date and time." };

  const { dentistId, serviceId, dateISO, startTime } = parsed.data;
  const invalid = validateWhen(dateISO, startTime);
  if (invalid) return { ok: false, error: invalid };

  const error = await createAppointment(session.user.userId, dentistId, serviceId, dateISO, startTime);
  if (error) return { ok: false, error };

  redirect("/appointments?booked=1");
}

export async function createWalkInAction(input: {
  mobile: string;
  fullName?: string;
  dentistId: number;
  serviceId: number;
  dateISO: string;
  startTime: string;
}): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Please log in." };
  if (session.user.role !== "RECEPTIONIST") {
    return { ok: false, error: "Only the receptionist can book for walk-in patients." };
  }

  const patientData = walkInSchema.safeParse({ mobile: input.mobile, fullName: input.fullName });
  if (!patientData.success) {
    const message = patientData.error.issues[0]?.message ?? "Enter a valid patient.";
    return { ok: false, error: message };
  }

  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a dentist, service, date and time." };

  const { dentistId, serviceId, dateISO, startTime } = parsed.data;
  const invalid = validateWhen(dateISO, startTime);
  if (invalid) return { ok: false, error: invalid };

  const { mobile, fullName } = patientData.data;
  const prisma = getPrisma();
  let patient = await prisma.user.findUnique({ where: { mobile } });

  if (patient && patient.role !== "PATIENT") {
    return { ok: false, error: "This mobile number belongs to a staff account." };
  }

  if (!patient) {
    if (!fullName || fullName.length < 2) {
      return { ok: false, error: "Enter the patient's full name to add a new patient." };
    }
    try {
      patient = await prisma.user.create({ data: { fullName, mobile, role: "PATIENT" } });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      patient = await prisma.user.findUnique({ where: { mobile } });
      if (!patient) return { ok: false, error: "Could not find or create the patient." };
    }
  }

  const error = await createAppointment(patient.userId, dentistId, serviceId, dateISO, startTime);
  if (error) return { ok: false, error };

  redirect(`/reception?booked=1&date=${dateISO}`);
}

export async function cancelAppointmentAction(appointmentId: number): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Please log in." };

  const id = Number(appointmentId);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "Invalid appointment." };

  const prisma = getPrisma();
  const appointment = await prisma.appointment.findUnique({ where: { appointmentId: id } });
  if (!appointment) return { ok: false, error: "Appointment not found." };

  const role = session.user.role;
  if (role === "PATIENT" && appointment.patientId !== session.user.userId) {
    return { ok: false, error: "You can only cancel your own appointments." };
  }
  if (role !== "PATIENT" && role !== "RECEPTIONIST") {
    return { ok: false, error: "You cannot cancel this appointment." };
  }
  if (appointment.status !== "BOOKED") {
    return { ok: false, error: "This appointment is already cancelled." };
  }
  if (isPast(dbDateToISO(appointment.apptDate), appointment.startTime)) {
    return { ok: false, error: "Only upcoming appointments can be cancelled." };
  }

  await prisma.appointment.update({ where: { appointmentId: id }, data: { status: "CANCELLED" } });

  revalidatePath("/appointments");
  revalidatePath("/reception");
  return { ok: true };
}

export async function findPatientAction(mobile: string): Promise<{ found: boolean; fullName?: string; error?: string }> {
  const session = await auth();
  if (session?.user.role !== "RECEPTIONIST") return { found: false, error: "Not allowed." };

  const parsed = walkInSchema.shape.mobile.safeParse(mobile);
  if (!parsed.success) return { found: false, error: "Enter a mobile number like 05XXXXXXXX." };

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({ where: { mobile: parsed.data } });
  if (!user || user.role !== "PATIENT") return { found: false };
  return { found: true, fullName: user.fullName };
}
