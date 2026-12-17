import { z } from "zod";

export const SEPARATOR = "::";

export const deckNameSchema = z
  .string({ error: "Name is required." })
  .max(200, "Name must be at most 200 characters.")
  .transform((name) => name.split(SEPARATOR).map((segment) => segment.trim()))
  .refine((segments) => segments.some(Boolean), "Name is required.")
  .refine((segments) => segments.every(Boolean), `Each part of the name between "${SEPARATOR}" must be non-empty.`)
  .refine((segments) => segments.every((s) => s.length <= 80), "Each part of the name must be at most 80 characters.")
  .transform((segments) => segments.join(SEPARATOR));

const optionalText = (label: string, max: number) =>
  z
    .string({ error: `${label} must be a string.` })
    .trim()
    .max(max, `${label} must be at most ${max} characters.`)
    .nullish()
    .transform((value) => value || null);

const subject = optionalText("Subject", 80);
const description = optionalText("Description", 500);

export const createDeckSchema = z.object({
  name: deckNameSchema,
  subject,
  description,
  isPublic: z.boolean({ error: "isPublic must be a boolean." }).default(false),
});

export const updateDeckSchema = z
  .object({
    name: deckNameSchema.optional(),
    subject: subject.optional(),
    description: description.optional(),
    isPublic: z.boolean({ error: "isPublic must be a boolean." }).optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    "Send name, subject, description, isPublic, or any of them together.",
  );

const front = z.string({ error: "Front is required." }).trim().min(1, "Front is required.").max(500, "Front must be at most 500 characters.");
const back = z.string({ error: "Back is required." }).trim().min(1, "Back is required.").max(2000, "Back must be at most 2000 characters.");

export const createCardSchema = z.object({ front, back });

export const updateCardSchema = z
  .object({ front: front.optional(), back: back.optional() })
  .refine((input) => input.front !== undefined || input.back !== undefined, "Send front, back, or both.");

export const MAX_SESSION_ANSWERS = 5000;

export const createSessionSchema = z.object({
  answers: z
    .array(
      z.object({
        cardId: z.number({ error: "cardId must be a number." }).int("cardId must be an integer.").positive("cardId must be positive."),
        result: z.enum(["PASS", "AGAIN"], { error: 'result must be "PASS" or "AGAIN".' }),
        answeredAt: z.iso.datetime({ error: "answeredAt must be an ISO date-time." }).optional(),
      }),
      { error: "answers must be an array." },
    )
    .min(1, "Answer at least one card.")
    .max(MAX_SESSION_ANSWERS, `A session can hold at most ${MAX_SESSION_ANSWERS} answers.`),
});

export const usernameSchema = z
  .string({ error: "Username is required." })
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(32, "Username must be at most 32 characters.")
  .regex(/^[A-Za-z0-9_.]+$/, "Username can only contain letters, digits, _ and .");

export const passwordSchema = z
  .string({ error: "Password is required." })
  .min(8, "Password must be at least 8 characters.")
  .max(256, "Password must be at most 256 characters.");

const requiredString = (message: string) => z.string({ error: message }).min(1, message);

const passwordsMatch = (input: { confirmPassword: string }, password: string | undefined) =>
  password === undefined || input.confirmPassword === password;

export const signupSchema = z
  .object({
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string({ error: "Confirm your password." }),
  })
  .refine((input) => passwordsMatch(input, input.password), {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const loginSchema = z.object({
  username: requiredString("Username is required.").trim(),
  password: requiredString("Password is required."),
});

export const updateUsernameSchema = z.object({ username: usernameSchema });

export const changePasswordSchema = z
  .object({
    currentPassword: requiredString("Enter your current password."),
    newPassword: passwordSchema,
    confirmPassword: z.string({ error: "Confirm your new password." }),
  })
  .refine((input) => passwordsMatch(input, input.newPassword), {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const deleteAccountSchema = z.object({ password: requiredString("Enter your password.") });

export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type UpdateDeckInput = z.infer<typeof updateDeckSchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionAnswer = CreateSessionInput["answers"][number];
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
