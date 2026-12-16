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

export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type UpdateDeckInput = z.infer<typeof updateDeckSchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
