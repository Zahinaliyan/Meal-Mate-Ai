import { z } from "zod";

/** The exact word a user must type to confirm account deletion (D6). */
export const DELETE_CONFIRMATION_WORD = "DELETE";

export const deleteAccountSchema = z.strictObject({
  confirmation: z
    .string({ error: `Type ${DELETE_CONFIRMATION_WORD} to confirm.` })
    .max(20, { error: `Type ${DELETE_CONFIRMATION_WORD} to confirm.` })
    .refine((value) => value.trim() === DELETE_CONFIRMATION_WORD, {
      error: `Type ${DELETE_CONFIRMATION_WORD} in capital letters to confirm.`,
    }),
});
