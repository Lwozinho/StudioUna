import { ExpenseCategoryKind } from "@prisma/client";
import { z } from "zod";

export const createExpenseCategoryBodySchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da categoria.").max(80),
  kind: z.nativeEnum(ExpenseCategoryKind),
});

export const createExpenseBodySchema = z.object({
  categoryId: z.string().uuid("Categoria inválida."),
  description: z.string().trim().min(2, "Informe a descrição do gasto.").max(160),
  amountInCents: z
    .number()
    .int()
    .positive("O valor da despesa deve ser maior que zero."),
  incurredOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data no formato YYYY-MM-DD."),
  notes: z.string().trim().max(400).optional(),
});

export const listExpensesQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Informe o mês no formato YYYY-MM.")
    .optional(),
});

export const expenseParamsSchema = z.object({
  id: z.string().uuid("ID da despesa inválido."),
});

export type CreateExpenseBody = z.infer<typeof createExpenseBodySchema>;
