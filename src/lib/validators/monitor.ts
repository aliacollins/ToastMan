import { z } from "zod";

export const createMonitorSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  url: z.string().min(1, "URL is required").refine(
    (val) => {
      try {
        new URL(val);
        return true;
      } catch {
        // Allow URLs without protocol by prepending https://
        try {
          new URL(`https://${val}`);
          return true;
        } catch {
          return false;
        }
      }
    },
    { message: "Must be a valid URL (e.g., https://api.example.com)" }
  ),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]).default("GET"),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.any().optional(),
  interval: z.number().int().min(60).max(86400).default(300),
  timeout: z.number().int().min(1).max(120).default(30),
  expectedStatus: z.number().int().min(100).max(599).optional().default(200),
  isActive: z.boolean().default(true),
  alertChannelIds: z.array(z.string().uuid()).optional(),
});

export const updateMonitorSchema = createMonitorSchema.partial();

export type CreateMonitorInput = z.infer<typeof createMonitorSchema>;
export type UpdateMonitorInput = z.infer<typeof updateMonitorSchema>;
