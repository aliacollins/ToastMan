import { z } from "zod";

export const createStatusPageSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(1000).optional(),
  monitorIds: z.array(z.string().uuid()).default([]),
  isPublic: z.boolean().default(true),
  customDomain: z.string().max(255).optional(),
});

export const updateStatusPageSchema = createStatusPageSchema.partial();

export type CreateStatusPageInput = z.infer<typeof createStatusPageSchema>;
export type UpdateStatusPageInput = z.infer<typeof updateStatusPageSchema>;
