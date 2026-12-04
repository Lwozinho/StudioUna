import { z } from "zod";

export const createServiceBodySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do procedimento.").max(120),
  defaultPriceInCents: z
    .number()
    .int("O preço deve ser informado em centavos.")
    .nonnegative("O preço não pode ser negativo."),
  defaultDurationMinutes: z
    .number()
    .int()
    .min(5, "Duração mínima de 5 minutos.")
    .max(600, "Duração máxima de 600 minutos."),
});

export const updateServiceBodySchema = createServiceBodySchema
  .extend({
    isActive: z.boolean().optional(),
  })
  .partial();

export const serviceParamsSchema = z.object({
  id: z.string().uuid("ID do serviço inválido."),
});

export const listServicesQuerySchema = z.object({
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});
