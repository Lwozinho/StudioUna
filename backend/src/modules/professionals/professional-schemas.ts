import { ProfessionalRole } from "@prisma/client";
import { z } from "zod";

export const createProfessionalBodySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da profissional.").max(120),
  role: z.nativeEnum(ProfessionalRole).default(ProfessionalRole.STAFF),
  specialty: z.string().trim().max(120).optional(),
  defaultCommissionRateBps: z.number().int().min(0).max(10000).default(4000),
});

export const updateProfessionalBodySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    role: z.nativeEnum(ProfessionalRole).optional(),
    specialty: z.string().trim().max(120).nullable().optional(),
    defaultCommissionRateBps: z.number().int().min(0).max(10000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar.",
  });

export const professionalParamsSchema = z.object({
  id: z.string().uuid("ID da profissional inválido."),
});

export const appointmentServiceParamsSchema = z.object({
  itemId: z.string().uuid("ID do procedimento inválido."),
});

export const listProfessionalsQuerySchema = z.object({
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const commissionsQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
});

export const markCommissionPaidBodySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
});

export const toggleItemCommissionPaidBodySchema = z.object({
  paid: z.boolean(),
});

export type CreateProfessionalBody = z.infer<typeof createProfessionalBodySchema>;
export type UpdateProfessionalBody = z.infer<typeof updateProfessionalBodySchema>;
