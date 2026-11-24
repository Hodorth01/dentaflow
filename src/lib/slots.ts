import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

import { CLINIC_OPEN_DAYS, CLINIC_TZ, CLOSE_MINUTES, OPEN_MINUTES, SLOT_MINUTES } from "./constants";

function minutesToLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/** All valid slot labels for one clinic day: 09:00 .. 16:30 (16 slots). */
export function slotLabels(): string[] {
  const labels: string[] = [];
  for (let minutes = OPEN_MINUTES; minutes < CLOSE_MINUTES; minutes += SLOT_MINUTES) {
    labels.push(minutesToLabel(minutes));
  }
  return labels;
}

export function isValidSlot(label: string): boolean {
  return slotLabels().includes(label);
}

/** Slots that are not already booked. */
export function freeSlots(booked: string[]): string[] {
  const taken = new Set(booked);
  return slotLabels().filter((label) => !taken.has(label));
}

function parseDateParts(dateISO: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateISO.split("-").map(Number);
  return { year, month, day };
}

/** Current calendar date in the clinic timezone (YYYY-MM-DD). */
export function todayISO(now: Date = new Date()): string {
  return format(new TZDate(now, CLINIC_TZ), "yyyy-MM-dd");
}

/** Day of week (0=Sun .. 6=Sat) for a calendar date, independent of timezone. */
export function clinicWeekday(dateISO: string): number {
  const { year, month, day } = parseDateParts(dateISO);
  return new Date(year, month - 1, day).getDay();
}

/** The clinic only accepts Sunday to Thursday. */
export function isClinicDay(dateISO: string): boolean {
  return (CLINIC_OPEN_DAYS as readonly number[]).includes(clinicWeekday(dateISO));
}

/** The given date, or the next Sunday–Thursday date if it falls on a weekend. */
export function nextClinicDayISO(fromISO: string): string {
  const { year, month, day } = parseDateParts(fromISO);
  const date = new Date(year, month - 1, day);

  for (let step = 0; step < 7; step += 1) {
    if ((CLINIC_OPEN_DAYS as readonly number[]).includes(date.getDay())) {
      return format(date, "yyyy-MM-dd");
    }
    date.setDate(date.getDate() + 1);
  }

  return fromISO;
}

/** True when the given date + slot is in the past in the clinic timezone. */
export function isPast(dateISO: string, label: string, now: Date = new Date()): boolean {
  const { year, month, day } = parseDateParts(dateISO);
  const [hours, minutes] = label.split(":").map(Number);
  // Build the wall-clock time in the clinic timezone from its components so the
  // result does not depend on the machine's local timezone.
  const start = new TZDate(year, month - 1, day, hours, minutes, 0, 0, CLINIC_TZ);
  return start.getTime() <= now.getTime();
}

/** Formatted like the wireframes: "Sun, 7 Dec 2026". */
export function formatDateLong(dateISO: string): string {
  const { year, month, day } = parseDateParts(dateISO);
  return format(new Date(year, month - 1, day), "EEE, d MMM yyyy");
}

/** Use for <input type="date"> values coming back from the browser. */
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
