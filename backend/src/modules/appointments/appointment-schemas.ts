import { AppointmentStatus } from "@prisma/client";
import { z } from "zod";

const appointmentServiceInputSchema = z.object({
  serviceId: z.string().uuid("ID do serviço inválido."),
  professionalId: z.string().uuid("ID da profissional inválido.").optional(),
  priceInCentsOverride: z.number().int().nonnegative().optional(),
  durationMinutesOverride: z.number().int().min(5).max(600).optional(),
  commissionRateBpsOverride: z.number().int().min(0).max(10000).optional(),
});

export const createAppointmentBodySchema = z.object({
  clientId: z.string().uuid("ID da cliente inválido."),
  startsAt: z.string().datetime("Data/hora de início inválida (use ISO 8601)."),
  services: z
    .array(appointmentServiceInputSchema)
    .min(1, "Selecione ao menos um procedimento."),
  discountInCents: z.number().int().nonnegative().default(0),
  allowOverlap: z.boolean().default(false),
  notes: z.string().trim().max(500).optional(),
});

export const updateAppointmentStatusBodySchema = z.object({
  status: z.nativeEnum(AppointmentStatus),
});

export const updateAppointmentBodySchema = z.object({
  startsAt: z.string().datetime().optional(),
  discountInCents: z.number().int().nonnegative().optional(),
  allowOverlap: z.boolean().default(false),
  notes: z.string().trim().max(500).nullable().optional(),
  status: z.nativeEnum(AppointmentStatus).optional(),
});

export const listAppointmentsQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data no formato YYYY-MM-DD.")
    .optional(),
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
  professionalId: z.string().uuid().optional(),
});

export const appointmentParamsSchema = z.object({
  id: z.string().uuid("ID do agendamento inválido."),
});

export type CreateAppointmentBody = z.infer<typeof createAppointmentBodySchema>;
export type UpdateAppointmentBody = z.infer<typeof updateAppointmentBodySchema>;
