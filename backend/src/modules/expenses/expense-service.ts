import type { ExpenseCategoryKind } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { getTodayBrazilIso } from "../../utils/date.js";
import type { CreateExpenseBody } from "./expense-schemas.js";

export class ExpenseService {
  public async listCategories() {
    return prisma.expenseCategory.findMany({
      orderBy: [{ kind: "asc" }, { name: "asc" }],
    });
  }

  public async createCategory(name: string, kind: ExpenseCategoryKind) {
    const existing = await prisma.expenseCategory.findUnique({
      where: { name: name.trim() },
    });
    if (existing) {
      throw new AppError(
        "Já existe uma categoria com este nome.",
        409,
        "CATEGORY_ALREADY_EXISTS",
      );
    }

    return prisma.expenseCategory.create({
      data: { name: name.trim(), kind },
    });
  }

  public async listByMonth(yearMonth?: string) {
    const targetMonth = yearMonth ?? getTodayBrazilIso().slice(0, 7);
    const [yearStr, monthStr] = targetMonth.split("-");
    const startDate = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
    const endDate = new Date(Date.UTC(Number(yearStr), Number(monthStr), 0));

    const expenses = await prisma.expense.findMany({
      where: {
        incurredOn: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: { category: true },
      orderBy: [{ incurredOn: "desc" }, { createdAt: "desc" }],
    });

    const totalInCents = expenses.reduce(
      (sum, item) => sum + item.amountInCents,
      0,
    );

    return {
      month: targetMonth,
      totalInCents,
      expenses,
    };
  }

  public async create(input: CreateExpenseBody) {
    const category = await prisma.expenseCategory.findUnique({
      where: { id: input.categoryId },
    });

    if (!category) {
      throw new AppError("Categoria não encontrada.", 404, "CATEGORY_NOT_FOUND");
    }

    const [yearStr, monthStr, dayStr] = input.incurredOn.split("-");
    const incurredOnDate = new Date(
      Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)),
    );

    return prisma.expense.create({
      data: {
        categoryId: input.categoryId,
        description: input.description,
        amountInCents: input.amountInCents,
        incurredOn: incurredOnDate,
        notes: input.notes ?? null,
      },
      include: { category: true },
    });
  }

  public async remove(id: string): Promise<void> {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Despesa não encontrada.", 404, "EXPENSE_NOT_FOUND");
    }
    await prisma.expense.delete({ where: { id } });
  }
}
