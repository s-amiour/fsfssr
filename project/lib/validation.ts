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

export const createDeckSchema = z.object({
  name: deckNameSchema,
  subject: z.string({ error: "Subject is required." }).trim().min(1, "Subject is required.").max(60, "Subject must be at most 60 characters."),
  isPublic: z.boolean({ error: "isPublic must be a boolean." }).default(false),
});

export const createCardSchema = z.object({
  question: z.string({ error: "Question is required." }).trim().min(1, "Question is required.").max(500, "Question must be at most 500 characters."),
  answer: z.string({ error: "Answer is required." }).trim().min(1, "Answer is required.").max(2000, "Answer must be at most 2000 characters."),
});

export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
