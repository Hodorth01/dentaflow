import type { Role } from "@prisma/client";

export const ROLE_HOME: Record<Role, string> = {
  PATIENT: "/appointments",
  RECEPTIONIST: "/reception",
  DENTIST: "/schedule",
};

export const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "Patient",
  RECEPTIONIST: "Receptionist",
  DENTIST: "Dentist",
};
