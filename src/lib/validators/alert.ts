import { z } from "zod";

export const createAlertChannelSchema = z.object({
  type: z.enum(["EMAIL", "SLACK", "DISCORD", "WEBHOOK"]),
  name: z.string().min(1, "Name is required").max(100),
  config: z.object({
    email: z.string().email().optional(),
    webhookUrl: z.string().url().optional(),
  }),
  isActive: z.boolean().default(true),
});

export const updateAlertChannelSchema = createAlertChannelSchema.partial();

export type CreateAlertChannelInput = z.infer<typeof createAlertChannelSchema>;
export type UpdateAlertChannelInput = z.infer<typeof updateAlertChannelSchema>;
