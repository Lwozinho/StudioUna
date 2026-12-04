import { z } from "zod";

export const dashboardQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
});
