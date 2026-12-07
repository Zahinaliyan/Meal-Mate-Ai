import { z } from "zod";

/**
 * Auth input schemas, shared by the client forms and the server actions.
 * The server always re-validates: client checks are only for fast feedback.
 *
 * Password policy (D9) matches supabase/config.jsonc:
 * 8–72 characters (72 is bcrypt's limit), at least one letter and one digit.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const EMAIL_MAX = 254;

export const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .min(1, { error: "Enter your email address." })
  .max(EMAIL_MAX, { error: "Email address is too long." })
  .pipe(z.email({ error: "Enter a valid email address." }))
  .transform((email) => email.toLowerCase());

export const newPasswordSchema = z
  .string({ error: "Enter a password." })
  .min(PASSWORD_MIN, { error: `Password must be at least ${PASSWORD_MIN} characters.` })
  .max(PASSWORD_MAX, { error: `Password must be at most ${PASSWORD_MAX} characters.` })
  .regex(/[A-Za-z]/, { error: "Password must contain at least one letter." })
  .regex(/[0-9]/, { error: "Password must contain at least one digit." });

/** Sign-in only checks presence and length: the policy may have changed since sign-up. */
const existingPasswordSchema = z
  .string({ error: "Enter your password." })
  .min(1, { error: "Enter your password." })
  .max(PASSWORD_MAX, { error: `Password must be at most ${PASSWORD_MAX} characters.` });

const confirmPasswordSchema = z.string({ error: "Confirm your password." }).min(1, {
  error: "Confirm your password.",
});

function passwordsMatch(value: { password: string; confirmPassword: string }) {
  return value.password === value.confirmPassword;
}
const PASSWORDS_DIFFER = { error: "Passwords do not match.", path: ["confirmPassword"] };

export const signUpSchema = z
  .strictObject({
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .refine(passwordsMatch, PASSWORDS_DIFFER);

export const signInSchema = z.strictObject({
  email: emailSchema,
  password: existingPasswordSchema,
  /** Where to go after sign-in. Untrusted: always passed through safeRedirectPath. */
  next: z.string().max(512).optional(),
});

export const forgotPasswordSchema = z.strictObject({
  email: emailSchema,
});

export const resendVerificationSchema = forgotPasswordSchema;

export const resetPasswordSchema = z
  .strictObject({
    password: newPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .refine(passwordsMatch, PASSWORDS_DIFFER);

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
