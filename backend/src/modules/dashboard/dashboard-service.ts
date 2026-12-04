import { AppointmentStatus, ProfessionalRole } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import {
  calculateNetProfitInCents,
  formatCentsToCsvBrl,
} from "../../utils/currency.js";
import {
  getBrazilDayRangeUtc,
  getBrazilMonthRangeUtc,
  getTodayBrazilIso,
} from "../../utils/date.js";
import { buildWhatsAppLink } from "../../utils/whatsapp.js";
import { SettingsService } from "../settings/settings-service.js";

const settingsService = new SettingsService();

export interface MonthlyChartPointDto {
  month: string;
  netRevenueInCents: number;
  expensesInCents: number;
  netProfitInCents: number;
}

export interface ProfessionalPerformanceDto {
  professionalId: string;
  name: string;
  role: ProfessionalRole;
  specialty: string | null;
  defaultCommissionRateBps: number;
  servicesCount: number;
  revenueGeneratedInCents: number;
  commissionInCents: number;
  paidInCents: number;
  pendingInCents: number;
}

export interface BirthdayClientDto {
  id: string;
  name: string;
  phone: string;
  birthDay: number;
  birthMonth: number;
  isToday: boolean;
  whatsappUrl: string;
}

function buildRecentMonths(targetMonth: string, count: number): string[] {
  const [yearStr, monthStr] = targetMonth.split("-");
  const baseYear = Number(yearStr);
  const baseMonth = Number(monthStr) - 1;
  const result: string[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - offset, 1));
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    result.push(`${y}-${m}`);
  }

  return result;
}

function escapeCsvField(value: string): string {
  const sanitized = value.replaceAll('"', '""');
  return `"${sanitized}"`;
}

export class DashboardService {
  public async getSummary(yearMonth?: string, currentUserId?: string) {
    const todayIso = getTodayBrazilIso();
    const targetMonth = yearMonth ?? todayIso.slice(0, 7);
    const monthRange = getBrazilMonthRangeUtc(targetMonth);
    const todayRange = getBrazilDayRangeUtc(todayIso);

    const [yearStr, monthStr] = targetMonth.split("-");
    const targetMonthNumber = Number(monthStr);
    const todayMonthNumber = Number(todayIso.slice(5, 7));
    const todayDayNumber = Number(todayIso.slice(8, 10));

    const expenseStartDate = new Date(
      Date.UTC(Number(yearStr), targetMonthNumber - 1, 1),
    );
    const expenseEndDate = new Date(
      Date.UTC(Number(yearStr), targetMonthNumber, 0),
    );

    const [
      payments,
      expenses,
      monthAppointments,
      todayAppointmentsCount,
      professionals,
      monthServiceItems,
      birthdayClients,
      settings,
    ] = await Promise.all([
      prisma.payment.findMany({
        where: {
          paidAt: { gte: monthRange.startsAt, lte: monthRange.endsAt },
        },
      }),
      prisma.expense.findMany({
        where: {
          incurredOn: { gte: expenseStartDate, lte: expenseEndDate },
        },
        include: { category: true },
      }),
      prisma.appointment.findMany({
        where: {
          startsAt: { gte: monthRange.startsAt, lte: monthRange.endsAt },
        },
        select: { status: true, totalInCents: true },
      }),
      prisma.appointment.count({
        where: {
          startsAt: { gte: todayRange.startsAt, lte: todayRange.endsAt },
          status: {
            in: [
              AppointmentStatus.SCHEDULED,
              AppointmentStatus.CONFIRMED,
              AppointmentStatus.COMPLETED,
            ],
          },
        },
      }),
      prisma.professional.findMany({
        orderBy: [{ role: "asc" }, { name: "asc" }],
      }),
      prisma.appointmentService.findMany({
        where: {
          appointment: {
            startsAt: { gte: monthRange.startsAt, lte: monthRange.endsAt },
            status: {
              notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW],
            },
          },
        },
      }),
      prisma.client.findMany({
        where: {
          birthMonth: targetMonthNumber,
          birthDay: { not: null },
        },
        orderBy: [{ birthDay: "asc" }, { name: "asc" }],
      }),
      settingsService.getSettings(),
    ]);

    const grossRevenueInCents = payments.reduce(
      (sum, item) => sum + item.grossAmountInCents,
      0,
    );
    const totalFeesInCents = payments.reduce(
      (sum, item) => sum + item.feeInCents,
      0,
    );
    const netRevenueInCents = payments.reduce(
      (sum, item) => sum + item.netAmountInCents,
      0,
    );
    const totalExpensesInCents = expenses.reduce(
      (sum, item) => sum + item.amountInCents,
      0,
    );

    const buildPerformance = (
      professional: (typeof professionals)[number],
    ): ProfessionalPerformanceDto => {
      const items = monthServiceItems.filter(
        (item) => item.professionalId === professional.id,
      );
      const revenueGeneratedInCents = items.reduce(
        (sum, item) => sum + item.priceInCentsSnapshot,
        0,
      );
      const commissionInCents = items.reduce(
        (sum, item) => sum + item.commissionAmountInCents,
        0,
      );
      const paidInCents = items
        .filter((item) => item.commissionPaidAt !== null)
        .reduce((sum, item) => sum + item.commissionAmountInCents, 0);

      return {
        professionalId: professional.id,
        name: professional.name,
        role: professional.role,
        specialty: professional.specialty,
        defaultCommissionRateBps: professional.defaultCommissionRateBps,
        servicesCount: items.length,
        revenueGeneratedInCents,
        commissionInCents,
        paidInCents,
        pendingInCents: commissionInCents - paidInCents,
      };
    };

    const staffPerformance = professionals
      .filter((p) => p.role === ProfessionalRole.STAFF)
      .map(buildPerformance);

    const currentPartner = currentUserId
      ? professionals.find(
          (p) =>
            p.role === ProfessionalRole.PARTNER && p.userId === currentUserId,
        )
      : undefined;
    const myProLabore = currentPartner
      ? buildPerformance(currentPartner)
      : null;

    const staffCommissionsInCents = staffPerformance.reduce(
      (sum, p) => sum + p.commissionInCents,
      0,
    );
    const staffCommissionsPaidInCents = staffPerformance.reduce(
      (sum, p) => sum + p.paidInCents,
      0,
    );
    const staffCommissionsPendingInCents =
      staffCommissionsInCents - staffCommissionsPaidInCents;

    const operatingProfitInCents =
      netRevenueInCents - totalExpensesInCents - staffCommissionsInCents;

    const netProfitInCents = calculateNetProfitInCents(
      netRevenueInCents,
      totalExpensesInCents,
    );

    const appointmentsByStatus = {
      scheduled: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0,
    };

    for (const appointment of monthAppointments) {
      if (appointment.status === AppointmentStatus.SCHEDULED) {
        appointmentsByStatus.scheduled += 1;
      } else if (appointment.status === AppointmentStatus.CONFIRMED) {
        appointmentsByStatus.confirmed += 1;
      } else if (appointment.status === AppointmentStatus.COMPLETED) {
        appointmentsByStatus.completed += 1;
      } else if (appointment.status === AppointmentStatus.CANCELLED) {
        appointmentsByStatus.cancelled += 1;
      } else if (appointment.status === AppointmentStatus.NO_SHOW) {
        appointmentsByStatus.noShow += 1;
      }
    }

    const upcomingBirthdays: BirthdayClientDto[] = birthdayClients
      .filter((c): c is typeof c & { birthDay: number; birthMonth: number } =>
        Boolean(c.birthDay && c.birthMonth),
      )
      .map((client) => {
        const firstName = client.name.trim().split(/\s+/)[0] ?? client.name;
        const message = settings.whatsappBirthdayTemplate
          .replaceAll("{cliente}", firstName)
          .replaceAll("{studio}", settings.businessName);
        return {
          id: client.id,
          name: client.name,
          phone: client.phone,
          birthDay: client.birthDay,
          birthMonth: client.birthMonth,
          isToday:
            client.birthMonth === todayMonthNumber &&
            client.birthDay === todayDayNumber,
          whatsappUrl: buildWhatsAppLink(client.phone, message),
        };
      });

    const recentMonths = buildRecentMonths(targetMonth, 6);
    const monthlySeries: MonthlyChartPointDto[] = await Promise.all(
      recentMonths.map(async (monthKey) => {
        const range = getBrazilMonthRangeUtc(monthKey);
        const [yStr, mStr] = monthKey.split("-");
        const expStart = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 1));
        const expEnd = new Date(Date.UTC(Number(yStr), Number(mStr), 0));

        const [paymentAgg, expenseAgg] = await Promise.all([
          prisma.payment.aggregate({
            where: { paidAt: { gte: range.startsAt, lte: range.endsAt } },
            _sum: { netAmountInCents: true },
          }),
          prisma.expense.aggregate({
            where: { incurredOn: { gte: expStart, lte: expEnd } },
            _sum: { amountInCents: true },
          }),
        ]);

        const monthNetRevenue = paymentAgg._sum.netAmountInCents ?? 0;
        const monthExpenses = expenseAgg._sum.amountInCents ?? 0;

        return {
          month: monthKey,
          netRevenueInCents: monthNetRevenue,
          expensesInCents: monthExpenses,
          netProfitInCents: calculateNetProfitInCents(
            monthNetRevenue,
            monthExpenses,
          ),
        };
      }),
    );

    return {
      month: targetMonth,
      todayAppointmentsCount,
      totalMonthAppointmentsCount: monthAppointments.length,
      appointmentsByStatus,
      grossRevenueInCents,
      totalFeesInCents,
      netRevenueInCents,
      totalExpensesInCents,
      netProfitInCents,
      staffCommissionsInCents,
      staffCommissionsPaidInCents,
      staffCommissionsPendingInCents,
      operatingProfitInCents,
      myProLabore,
      staffPerformance,
      upcomingBirthdays,
      monthlySeries,
    };
  }

  public async generateMonthlyCsv(yearMonth?: string): Promise<{
    filename: string;
    csvContent: string;
  }> {
    const targetMonth = yearMonth ?? getTodayBrazilIso().slice(0, 7);
    const monthRange = getBrazilMonthRangeUtc(targetMonth);
    const [yearStr, monthStr] = targetMonth.split("-");
    const expStart = new Date(
      Date.UTC(Number(yearStr), Number(monthStr) - 1, 1),
    );
    const expEnd = new Date(Date.UTC(Number(yearStr), Number(monthStr), 0));

    const [payments, expenses] = await Promise.all([
      prisma.payment.findMany({
        where: { paidAt: { gte: monthRange.startsAt, lte: monthRange.endsAt } },
        include: {
          appointment: {
            include: { client: true, services: true },
          },
        },
        orderBy: { paidAt: "asc" },
      }),
      prisma.expense.findMany({
        where: { incurredOn: { gte: expStart, lte: expEnd } },
        include: { category: true },
        orderBy: { incurredOn: "asc" },
      }),
    ]);

    const header = [
      "Tipo",
      "Data",
      "Descrição",
      "Categoria/Método",
      "Valor Bruto (R$)",
      "Taxa (R$)",
      "Valor Líquido (R$)",
    ].join(";");

    const rows: string[] = [header];

    for (const payment of payments) {
      const servicesLabel = payment.appointment.services
        .map((s) => `${s.serviceNameSnapshot} (${s.professionalNameSnapshot})`)
        .join(" + ");
      const dateStr = payment.paidAt.toISOString().slice(0, 10);
      rows.push(
        [
          "RECEITA",
          dateStr,
          `${payment.appointment.client.name} - ${servicesLabel}`,
          `${payment.type}/${payment.method}`,
          formatCentsToCsvBrl(payment.grossAmountInCents),
          formatCentsToCsvBrl(payment.feeInCents),
          formatCentsToCsvBrl(payment.netAmountInCents),
        ]
          .map(escapeCsvField)
          .join(";"),
      );
    }

    for (const expense of expenses) {
      const dateStr = expense.incurredOn.toISOString().slice(0, 10);
      rows.push(
        [
          "DESPESA",
          dateStr,
          expense.description,
          expense.category.name,
          `-${formatCentsToCsvBrl(expense.amountInCents)}`,
          "0,00",
          `-${formatCentsToCsvBrl(expense.amountInCents)}`,
        ]
          .map(escapeCsvField)
          .join(";"),
      );
    }

    const csvContent = `\uFEFF${rows.join("\n")}`;

    return {
      filename: `relatorio-studio-una-${targetMonth}.csv`,
      csvContent,
    };
  }
}
