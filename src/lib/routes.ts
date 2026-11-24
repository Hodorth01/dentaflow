import type { Role } from "@/generated/prisma/enums";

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
