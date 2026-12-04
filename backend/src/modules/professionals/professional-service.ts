import { AppointmentStatus, ProfessionalRole } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { getBrazilMonthRangeUtc, getTodayBrazilIso } from "../../utils/date.js";
import type {
  CreateProfessionalBody,
  UpdateProfessionalBody,
} from "./professional-schemas.js";

export interface CommissionServiceItemDto {
  id: string;
  appointmentId: string;
  startsAt: Date;
  status: AppointmentStatus;
  clientName: string;
  serviceNameSnapshot: string;
  priceInCentsSnapshot: number;
  commissionRateBps: number;
  commissionAmountInCents: number;
  commissionPaidAt: Date | null;
}

export interface ProfessionalCommissionSummaryDto {
  professionalId: string;
  name: string;
  role: ProfessionalRole;
  specialty: string | null;
  defaultCommissionRateBps: number;
  isActive: boolean;
  isPrivatePartner: boolean;
  completedServicesCount: number;
  revenueGeneratedInCents: number;
  totalCommissionInCents: number;
  paidCommissionInCents: number;
  pendingCommissionInCents: number;
  items: CommissionServiceItemDto[];
}

function isOtherPartner(
  professional: { role: ProfessionalRole; userId: string | null },
  currentUserId?: string,
): boolean {
  return (
    professional.role === ProfessionalRole.PARTNER &&
    Boolean(currentUserId) &&
    professional.userId !== currentUserId
  );
}

export class ProfessionalService {
  public async list(includeInactive = false, currentUserId?: string) {
    const professionals = await prisma.professional.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });

    return professionals.map((professional) => {
      const privatePartner = isOtherPartner(professional, currentUserId);
      return {
        id: professional.id,
        name: professional.name,
        role: professional.role,
        specialty: professional.specialty,
        defaultCommissionRateBps: privatePartner
          ? 0
          : professional.defaultCommissionRateBps,
        isActive: professional.isActive,
        isPrivatePartner: privatePartner,
      };
    });
  }

  public async create(input: CreateProfessionalBody) {
    return prisma.professional.create({
      data: {
        name: input.name.trim(),
        role: input.role,
        specialty: input.specialty?.trim() || null,
        defaultCommissionRateBps: input.defaultCommissionRateBps,
      },
    });
  }

  public async update(
    id: string,
    input: UpdateProfessionalBody,
    currentUserId?: string,
  ) {
    const existing = await prisma.professional.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(
        "Profissional não encontrada.",
        404,
        "PROFESSIONAL_NOT_FOUND",
      );
    }

    if (
      isOtherPartner(existing, currentUserId) &&
      input.defaultCommissionRateBps !== undefined
    ) {
      throw new AppError(
        "O percentual de pró-labore de outra sócia é privado.",
        403,
        "FORBIDDEN_PARTNER_DATA",
      );
    }

    return prisma.professional.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.specialty !== undefined ? { specialty: input.specialty } : {}),
        ...(input.defaultCommissionRateBps !== undefined
          ? { defaultCommissionRateBps: input.defaultCommissionRateBps }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  public async getMonthlyCommissions(
    yearMonth?: string,
    currentUserId?: string,
  ): Promise<{
    month: string;
    professionals: ProfessionalCommissionSummaryDto[];
  }> {
    const targetMonth = yearMonth ?? getTodayBrazilIso().slice(0, 7);
    const { startsAt, endsAt } = getBrazilMonthRangeUtc(targetMonth);

    const [professionals, serviceItems] = await Promise.all([
      prisma.professional.findMany({
        orderBy: [{ role: "asc" }, { name: "asc" }],
      }),
      prisma.appointmentService.findMany({
        where: {
          appointment: {
            startsAt: { gte: startsAt, lte: endsAt },
            status: {
              notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW],
            },
          },
        },
        include: {
          appointment: {
            include: { client: true },
          },
        },
        orderBy: {
          appointment: { startsAt: "desc" },
        },
      }),
    ]);

    const summaries: ProfessionalCommissionSummaryDto[] = professionals.map(
      (professional) => {
        const privatePartner = isOtherPartner(professional, currentUserId);
        if (privatePartner) {
          return {
            professionalId: professional.id,
            name: professional.name,
            role: professional.role,
            specialty: professional.specialty,
            defaultCommissionRateBps: 0,
            isActive: professional.isActive,
            isPrivatePartner: true,
            completedServicesCount: 0,
            revenueGeneratedInCents: 0,
            totalCommissionInCents: 0,
            paidCommissionInCents: 0,
            pendingCommissionInCents: 0,
            items: [],
          };
        }

        const itemsForProf = serviceItems.filter(
          (item) => item.professionalId === professional.id,
        );

        const revenueGeneratedInCents = itemsForProf.reduce(
          (sum, item) => sum + item.priceInCentsSnapshot,
          0,
        );
        const totalCommissionInCents = itemsForProf.reduce(
          (sum, item) => sum + item.commissionAmountInCents,
          0,
        );
        const paidCommissionInCents = itemsForProf
          .filter((item) => item.commissionPaidAt !== null)
          .reduce((sum, item) => sum + item.commissionAmountInCents, 0);
        const pendingCommissionInCents =
          totalCommissionInCents - paidCommissionInCents;

        return {
          professionalId: professional.id,
          name: professional.name,
          role: professional.role,
          specialty: professional.specialty,
          defaultCommissionRateBps: professional.defaultCommissionRateBps,
          isActive: professional.isActive,
          isPrivatePartner: false,
          completedServicesCount: itemsForProf.length,
          revenueGeneratedInCents,
          totalCommissionInCents,
          paidCommissionInCents,
          pendingCommissionInCents,
          items: itemsForProf.map((item) => ({
            id: item.id,
            appointmentId: item.appointmentId,
            startsAt: item.appointment.startsAt,
            status: item.appointment.status,
            clientName: item.appointment.client.name,
            serviceNameSnapshot: item.serviceNameSnapshot,
            priceInCentsSnapshot: item.priceInCentsSnapshot,
            commissionRateBps: item.commissionRateBps,
            commissionAmountInCents: item.commissionAmountInCents,
            commissionPaidAt: item.commissionPaidAt,
          })),
        };
      },
    );

    return {
      month: targetMonth,
      professionals: summaries,
    };
  }

  public async markMonthCommissionsPaid(
    professionalId: string,
    yearMonth?: string,
    currentUserId?: string,
  ): Promise<{ updatedCount: number; paidAt: Date }> {
    const existing = await prisma.professional.findUnique({
      where: { id: professionalId },
    });
    if (!existing) {
      throw new AppError(
        "Profissional não encontrada.",
        404,
        "PROFESSIONAL_NOT_FOUND",
      );
    }

    if (isOtherPartner(existing, currentUserId)) {
      throw new AppError(
        "Não é permitido alterar o pró-labore de outra sócia.",
        403,
        "FORBIDDEN_PARTNER_DATA",
      );
    }

    const targetMonth = yearMonth ?? getTodayBrazilIso().slice(0, 7);
    const { startsAt, endsAt } = getBrazilMonthRangeUtc(targetMonth);
    const paidAt = new Date();

    const result = await prisma.appointmentService.updateMany({
      where: {
        professionalId,
        commissionPaidAt: null,
        appointment: {
          startsAt: { gte: startsAt, lte: endsAt },
          status: {
            notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW],
          },
        },
      },
      data: { commissionPaidAt: paidAt },
    });

    return {
      updatedCount: result.count,
      paidAt,
    };
  }

  public async toggleItemCommissionPaid(
    itemId: string,
    paid: boolean,
    currentUserId?: string,
  ) {
    const existing = await prisma.appointmentService.findUnique({
      where: { id: itemId },
      include: { professional: true },
    });
    if (!existing) {
      throw new AppError(
        "Procedimento do agendamento não encontrado.",
        404,
        "APPOINTMENT_SERVICE_NOT_FOUND",
      );
    }

    if (
      existing.professional &&
      isOtherPartner(existing.professional, currentUserId)
    ) {
      throw new AppError(
        "Não é permitido alterar o pró-labore de outra sócia.",
        403,
        "FORBIDDEN_PARTNER_DATA",
      );
    }

    return prisma.appointmentService.update({
      where: { id: itemId },
      data: { commissionPaidAt: paid ? new Date() : null },
    });
  }
}
