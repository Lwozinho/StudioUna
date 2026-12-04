import { z } from "zod";

export const createClientBodySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da cliente.").max(120),
  phone: z
    .string()
    .trim()
    .min(10, "Informe um WhatsApp válido com DDD.")
    .max(20),
  birthDay: z.number().int().min(1).max(31).nullable().optional(),
  birthMonth: z.number().int().min(1).max(12).nullable().optional(),
  birthYear: z.number().int().min(1920).max(2026).nullable().optional(),
});

export const updateClientBodySchema = createClientBodySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar.",
  });

export const clientParamsSchema = z.object({
  id: z.string().uuid("ID da cliente inválido."),
});

export const listClientsQuerySchema = z.object({
  search: z.string().trim().optional(),
});
