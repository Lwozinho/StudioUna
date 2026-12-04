import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { calculateNetPaymentInCents } from "../../utils/currency.js";
import { getBrazilMonthRangeUtc, getTodayBrazilIso } from "../../utils/date.js";
import type { CreatePaymentBody } from "./payment-schemas.js";

export class PaymentService {
  public async listByMonth(yearMonth?: string) {
    const targetMonth = yearMonth ?? getTodayBrazilIso().slice(0, 7);
    const { startsAt, endsAt } = getBrazilMonthRangeUtc(targetMonth);

    const payments = await prisma.payment.findMany({
      where: {
        paidAt: {
          gte: startsAt,
          lte: endsAt,
        },
      },
      include: {
        appointment: {
          include: {
            client: true,
            services: true,
          },
        },
      },
      orderBy: { paidAt: "desc" },
    });

    return { month: targetMonth, payments };
  }

  public async create(input: CreatePaymentBody) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: input.appointmentId },
    });

    if (!appointment) {
      throw new AppError(
        "Agendamento não encontrado.",
        404,
        "APPOINTMENT_NOT_FOUND",
      );
    }

    if (input.feeInCents > input.grossAmountInCents) {
      throw new AppError(
        "A taxa não pode ser maior que o valor bruto recebido.",
        400,
        "INVALID_PAYMENT_FEE",
      );
    }

    const netAmountInCents = calculateNetPaymentInCents(
      input.grossAmountInCents,
      input.feeInCents,
    );

    return prisma.payment.create({
      data: {
        appointmentId: input.appointmentId,
        type: input.type,
        method: input.method,
        grossAmountInCents: input.grossAmountInCents,
        feeInCents: input.feeInCents,
        netAmountInCents,
        paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
      },
      include: {
        appointment: {
          include: { client: true },
        },
      },
    });
  }

  public async remove(id: string): Promise<void> {
    const existing = await prisma.payment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Pagamento não encontrado.", 404, "PAYMENT_NOT_FOUND");
    }
    await prisma.payment.delete({ where: { id } });
  }
}
