import { PaymentMethod, PaymentType } from "@prisma/client";
import { z } from "zod";

export const createPaymentBodySchema = z.object({
  appointmentId: z.string().uuid("ID do agendamento inválido."),
  type: z.nativeEnum(PaymentType),
  method: z.nativeEnum(PaymentMethod),
  grossAmountInCents: z
    .number()
    .int()
    .positive("O valor pago deve ser maior que zero."),
  feeInCents: z.number().int().nonnegative().default(0),
  paidAt: z.string().datetime().optional(),
});

export const listPaymentsQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
});

export const paymentParamsSchema = z.object({
  id: z.string().uuid("ID do pagamento inválido."),
});

export type CreatePaymentBody = z.infer<typeof createPaymentBodySchema>;
