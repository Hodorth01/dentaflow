// Fixed clinic configuration taken from the SRS (BR-01, BR-07).

export const CLINIC_TZ = "Asia/Riyadh";

export const OPEN_MINUTES = 9 * 60; // 09:00
export const CLOSE_MINUTES = 17 * 60; // 17:00 (exclusive)
export const SLOT_MINUTES = 30;

// Postgres EXTRACT(DOW ...) numbering: 0 = Sunday ... 4 = Thursday.
export const CLINIC_OPEN_DAYS = [0, 1, 2, 3, 4] as const;

export const SERVICES = ["Check-up", "Cleaning", "Filling", "Extraction"] as const;

export type ServiceName = (typeof SERVICES)[number];

export const DEMO_PASSWORD = "dentaflow123";
