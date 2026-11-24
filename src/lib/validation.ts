import { z } from "zod";

import { ISO_DATE } from "./slots";

export const mobileSchema = z
  .string()
  .trim()
  .regex(/^05\d{8}$/, "Enter a mobile number like 05XXXXXXXX");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const passwordSchema = z.string().min(8, "Password must be at least 8 characters");

export const identifierSchema = z
  .string()
  .trim()
  .min(1, "Enter your mobile number or email");

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: passwordSchema,
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  mobile: mobileSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const dateSchema = z.string().regex(ISO_DATE, "Choose a valid date");

export const bookSchema = z.object({
  dentistId: z.coerce.number().int().positive("Choose a dentist"),
  serviceId: z.coerce.number().int().positive("Choose a service"),
  dateISO: dateSchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a time"),
});

export const walkInSchema = z.object({
  mobile: mobileSchema,
  fullName: z.string().trim().max(100).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type BookInput = z.infer<typeof bookSchema>;

export type FieldErrors = Record<string, string[] | undefined>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const flattened = z.flattenError(error);
  return flattened.fieldErrors;
}
