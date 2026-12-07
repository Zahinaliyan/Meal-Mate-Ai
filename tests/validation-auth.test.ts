import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  emailSchema,
  forgotPasswordSchema,
  newPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

function fieldErrors(result: { success: boolean; error?: z.ZodError }): Partial<Record<string, string[]>> {
  return result.error ? z.flattenError(result.error).fieldErrors : {};
}

describe("emailSchema", () => {
  it("trims and lowercases a valid email", () => {
    expect(emailSchema.parse("  Cook@Example.TEST ")).toBe("cook@example.test");
  });

  it.each([
    ["", "Enter your email address."],
    ["   ", "Enter your email address."],
    ["not-an-email", "Enter a valid email address."],
    ["a@b", "Enter a valid email address."],
  ])("rejects %j", (input, message) => {
    const result = emailSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("rejects an oversized email (over 254 characters)", () => {
    const long = `${"a".repeat(250)}@example.test`;
    expect(emailSchema.safeParse(long).success).toBe(false);
  });

  it("rejects a non-string", () => {
    expect(emailSchema.safeParse(42).success).toBe(false);
    expect(emailSchema.safeParse(undefined).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it.each(["abcdefg1", "Passw0rd", `${"a".repeat(71)}1`])("accepts %j", (password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(true);
  });

  it.each([
    ["", "at least 8"],
    ["abc1", "at least 8"],
    ["abcdefgh", "one digit"],
    ["12345678", "one letter"],
    [`${"a".repeat(72)}1`, "at most 72"],
  ])("rejects %j", (password, message) => {
    const result = newPasswordSchema.safeParse(password);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message).join(" ")).toContain(message);
  });
});

describe("signUpSchema", () => {
  const valid = { email: "cook@example.test", password: "Passw0rd", confirmPassword: "Passw0rd" };

  it("accepts matching passwords", () => {
    expect(signUpSchema.parse(valid)).toEqual(valid);
  });

  it("reports mismatched passwords on confirmPassword", () => {
    const result = signUpSchema.safeParse({ ...valid, confirmPassword: "Passw0rd!" });
    expect(fieldErrors(result).confirmPassword).toEqual(["Passwords do not match."]);
  });

  it("reports every empty required field", () => {
    const result = signUpSchema.safeParse({ email: "", password: "", confirmPassword: "" });
    const errors = fieldErrors(result);
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
    expect(errors.confirmPassword).toBeDefined();
  });

  it("rejects unknown fields such as a client-supplied user id", () => {
    expect(signUpSchema.safeParse({ ...valid, userId: "someone-else" }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("accepts any non-empty password up to 72 characters", () => {
    expect(signInSchema.safeParse({ email: "a@example.test", password: "x" }).success).toBe(true);
  });

  it("rejects an empty or oversized password", () => {
    expect(signInSchema.safeParse({ email: "a@example.test", password: "" }).success).toBe(false);
    expect(
      signInSchema.safeParse({ email: "a@example.test", password: "x".repeat(73) }).success,
    ).toBe(false);
  });

  it("accepts an optional next path but limits its length", () => {
    expect(
      signInSchema.safeParse({ email: "a@example.test", password: "x", next: "/planner" }).success,
    ).toBe(true);
    expect(
      signInSchema.safeParse({ email: "a@example.test", password: "x", next: "/".repeat(513) })
        .success,
    ).toBe(false);
  });
});

describe("forgotPasswordSchema and resetPasswordSchema", () => {
  it("forgot password needs only a valid email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@example.test" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("reset password applies the password policy and matching rule", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "Passw0rd", confirmPassword: "Passw0rd" }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({ password: "password", confirmPassword: "password" }).success,
    ).toBe(false);
    expect(
      fieldErrors(resetPasswordSchema.safeParse({ password: "Passw0rd", confirmPassword: "x" }))
        .confirmPassword,
    ).toEqual(["Passwords do not match."]);
  });
});
