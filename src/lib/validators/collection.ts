import { z } from "zod";

export const createCollectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  url: z.string().min(1, "URL is required"),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]).default("GET"),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.any().optional(),
  sortOrder: z.number().int().default(0),
});

export const updateRequestSchema = createRequestSchema.partial();

export const createEnvironmentSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  variables: z.record(z.string(), z.string()),
});

export const updateEnvironmentSchema = createEnvironmentSchema.partial();

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type CreateEnvironmentInput = z.infer<typeof createEnvironmentSchema>;
export type UpdateEnvironmentInput = z.infer<typeof updateEnvironmentSchema>;
