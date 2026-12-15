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
  isPublic: z.boolean({ error: "isPublic must be a boolean." }).default(false),
});

const front = z.string({ error: "Front is required." }).trim().min(1, "Front is required.").max(500, "Front must be at most 500 characters.");
const back = z.string({ error: "Back is required." }).trim().min(1, "Back is required.").max(2000, "Back must be at most 2000 characters.");

export const createCardSchema = z.object({ front, back });

export const updateCardSchema = z
  .object({ front: front.optional(), back: back.optional() })
  .refine((input) => input.front !== undefined || input.back !== undefined, "Send front, back, or both.");

export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
