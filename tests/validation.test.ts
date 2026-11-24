import { describe, expect, it } from "vitest";

import { loginSchema, mobileSchema, registerSchema, walkInSchema } from "@/lib/validation";

describe("mobileSchema", () => {
  it("accepts Saudi mobile numbers", () => {
    expect(mobileSchema.safeParse("0501234567").success).toBe(true);
  });

  it("rejects malformed numbers", () => {
    expect(mobileSchema.safeParse("501234567").success).toBe(false);
    expect(mobileSchema.safeParse("05012345678").success).toBe(false);
    expect(mobileSchema.safeParse("abc").success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    const result = registerSchema.safeParse({
      fullName: "Sara Patient",
      mobile: "0501234567",
      email: "Sara@Example.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("sara@example.com");
  });

  it("rejects a short password and bad email", () => {
    const result = registerSchema.safeParse({
      fullName: "Sara",
      mobile: "0501234567",
      email: "not-an-email",
      password: "short",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires an identifier", () => {
    expect(loginSchema.safeParse({ identifier: "", password: "password123" }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: "sara@example.com", password: "password123" }).success).toBe(true);
  });
});

describe("walkInSchema", () => {
  it("makes the full name optional", () => {
    expect(walkInSchema.safeParse({ mobile: "0501234567" }).success).toBe(true);
    expect(walkInSchema.safeParse({ mobile: "0501234567", fullName: "Walk In" }).success).toBe(true);
  });
});
