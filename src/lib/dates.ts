function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Build a Date for a Prisma `@db.Date` column from "YYYY-MM-DD" (UTC midnight). */
export function dateISOToDb(dateISO: string): Date {
  return new Date(`${dateISO}T00:00:00.000Z`);
}

/** Read a Prisma `@db.Date` value back as "YYYY-MM-DD". */
export function dbDateToISO(value: Date): string {
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
}
