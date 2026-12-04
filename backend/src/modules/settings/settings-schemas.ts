import { z } from "zod";

export const updateSettingsBodySchema = z.object({
  businessName: z.string().trim().min(2).max(120).optional(),
  whatsappReminderTemplate: z.string().trim().min(10).max(1000).optional(),
  whatsappBirthdayTemplate: z.string().trim().min(10).max(1000).optional(),
});
