import { AppointmentStatus, ProfessionalRole } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import {
  allocateDiscountAcrossServices,
  calculateAppointmentTotalInCents,
  calculateCommissionInCents,
} from "../../utils/currency.js";
import {
  addMinutes,
  getBrazilDayRangeUtc,
  getBrazilMonthRangeUtc,
  getTodayBrazilIso,
  hasTimeOverlap,
} from "../../utils/date.js";
import {
  buildWhatsAppLink,
  renderWhatsAppReminderMessage,
} from "../../utils/whatsapp.js";
import { SettingsService } from "../settings/settings-service.js";
import type {
  CreateAppointmentBody,
  UpdateAppointmentBody,
} from "./appointment-schemas.js";

const settingsService = new SettingsService();

const ACTIVE_CONFLICT_STATUSES: AppointmentStatus[] = [
  AppointmentStatus.SCHEDULED,
  AppointmentStatus.CONFIRMED,
];

export interface WhatsAppQueueItemDto {
  appointmentId: string;
  startsAt: Date;
  status: AppointmentStatus;
  clientName: string;
  clientPhone: string;
  serviceNames: string[];
  message: string;
  whatsappUrl: string;
  reminderSentAt: Date | null;
}

export class AppointmentService {
  public async listByDate(
    dateIso?: string,
    professionalId?: string,
    currentUserId?: string,
  ) {
    const targetDate = dateIso ?? getTodayBrazilIso();
    const { startsAt, endsAt } = getBrazilDayRangeUtc(targetDate);

    const appointments = await prisma.appointment.findMany({
      where: {
        startsAt: {
          gte: startsAt,
          lte: endsAt,
        },
        ...(professionalId
          ? { services: { some: { professionalId } } }
          : {}),
      },
      include: {
        client: true,
        services: {
          include: {
            professional: {
              select: { role: true, userId: true },
            },
          },
        },
        payments: { orderBy: { paidAt: "asc" } },
      },
      orderBy: { startsAt: "asc" },
    });

    return {
      date: targetDate,
      appointments: appointments.map((appointment) => {
        const paidInCents = appointment.payments.reduce(
          (sum, payment) => sum + payment.grossAmountInCents,
          0,
        );
        const sanitizedServices = appointment.services.map((service) => {
          const isPrivatePartner =
            service.professional?.role === ProfessionalRole.PARTNER &&
            Boolean(currentUserId) &&
            service.professional.userId !== currentUserId;
          const { professional: _ignored, ...rest } = service;
          return {
            ...rest,
            commissionRateBps: isPrivatePartner ? 0 : rest.commissionRateBps,
            commissionAmountInCents: isPrivatePartner
              ? 0
              : rest.commissionAmountInCents,
            commissionPaidAt: isPrivatePartner ? null : rest.commissionPaidAt,
            isCommissionHidden: isPrivatePartner,
          };
        });

        return {
          ...appointment,
          services: sanitizedServices,
          paidInCents,
          remainingInCents: Math.max(0, appointment.totalInCents - paidInCents),
        };
      }),
    };
  }

  public async listByMonth(
    yearMonth: string,
    professionalId?: string,
    currentUserId?: string,
  ) {
    const { startsAt, endsAt } = getBrazilMonthRangeUtc(yearMonth);

    const appointments = await prisma.appointment.findMany({
      where: {
        startsAt: {
          gte: startsAt,
          lte: endsAt,
        },
        ...(professionalId
          ? { services: { some: { professionalId } } }
          : {}),
      },
      include: {
        client: true,
        services: {
          include: {
            professional: {
              select: { role: true, userId: true },
            },
          },
        },
        payments: { orderBy: { paidAt: "asc" } },
      },
      orderBy: { startsAt: "asc" },
    });

    return {
      month: yearMonth,
      appointments: appointments.map((appointment) => {
        const paidInCents = appointment.payments.reduce(
          (sum, payment) => sum + payment.grossAmountInCents,
          0,
        );
        const sanitizedServices = appointment.services.map((service) => {
          const isPrivatePartner =
            service.professional?.role === ProfessionalRole.PARTNER &&
            Boolean(currentUserId) &&
            service.professional.userId !== currentUserId;
          const { professional: _ignored, ...rest } = service;
          return {
            ...rest,
            commissionRateBps: isPrivatePartner ? 0 : rest.commissionRateBps,
            commissionAmountInCents: isPrivatePartner
              ? 0
              : rest.commissionAmountInCents,
            commissionPaidAt: isPrivatePartner ? null : rest.commissionPaidAt,
            isCommissionHidden: isPrivatePartner,
          };
        });

        return {
          ...appointment,
          services: sanitizedServices,
          paidInCents,
          remainingInCents: Math.max(0, appointment.totalInCents - paidInCents),
        };
      }),
    };
  }

  public async getWhatsAppQueue(dateIso?: string): Promise<{
    date: string;
    items: WhatsAppQueueItemDto[];
  }> {
    const targetDate = dateIso ?? getTodayBrazilIso();
    const { startsAt, endsAt } = getBrazilDayRangeUtc(targetDate);
    const settings = await settingsService.getSettings();

    const appointments = await prisma.appointment.findMany({
      where: {
        startsAt: {
          gte: startsAt,
          lte: endsAt,
        },
        status: {
          in: [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED],
        },
      },
      include: {
        client: true,
        services: true,
      },
      orderBy: { startsAt: "asc" },
    });

    const items: WhatsAppQueueItemDto[] = appointments.map((appointment) => {
      const serviceNames = appointment.services.map(
        (item) => item.serviceNameSnapshot,
      );
      const message = renderWhatsAppReminderMessage(
        settings.whatsappReminderTemplate,
        {
          clientName: appointment.client.name,
          startsAt: appointment.startsAt,
          serviceNames,
          studioName: settings.businessName,
        },
      );

      return {
        appointmentId: appointment.id,
        startsAt: appointment.startsAt,
        status: appointment.status,
        clientName: appointment.client.name,
        clientPhone: appointment.client.phone,
        serviceNames,
        message,
        whatsappUrl: buildWhatsAppLink(appointment.client.phone, message),
        reminderSentAt: appointment.reminderSentAt,
      };
    });

    return { date: targetDate, items };
  }

  public async create(input: CreateAppointmentBody, createdByUserId?: string) {
    const client = await prisma.client.findUnique({
      where: { id: input.clientId },
    });
    if (!client) {
      throw new AppError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    const uniqueServiceIds = [...new Set(input.services.map((s) => s.serviceId))];
    const requestedProfessionalIds = [
      ...new Set(
        input.services
          .map((s) => s.professionalId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const [catalogServices, catalogProfessionals] = await Promise.all([
      prisma.service.findMany({ where: { id: { in: uniqueServiceIds } } }),
      requestedProfessionalIds.length > 0
        ? prisma.professional.findMany({
            where: { id: { in: requestedProfessionalIds } },
          })
        : Promise.resolve([]),
    ]);

    const serviceMap = new Map(catalogServices.map((s) => [s.id, s]));
    const professionalMap = new Map(catalogProfessionals.map((p) => [p.id, p]));

    for (const item of input.services) {
      if (!serviceMap.has(item.serviceId)) {
        throw new AppError(
          "Um ou mais procedimentos selecionados não foram encontrados.",
          404,
          "SERVICE_NOT_FOUND",
        );
      }
      if (item.professionalId && !professionalMap.has(item.professionalId)) {
        throw new AppError(
          "Profissional selecionada não foi encontrada.",
          404,
          "PROFESSIONAL_NOT_FOUND",
        );
      }
    }

    const rawPrices = input.services.map((item) => {
      const catalog = serviceMap.get(item.serviceId)!;
      return item.priceInCentsOverride ?? catalog.defaultPriceInCents;
    });

    const effectivePrices = allocateDiscountAcrossServices(
      rawPrices,
      input.discountInCents,
    );

    const serviceSnapshots = input.services.map((item, index) => {
      const catalog = serviceMap.get(item.serviceId)!;
      const professional = item.professionalId
        ? professionalMap.get(item.professionalId)
        : undefined;
      const priceInCentsSnapshot = rawPrices[index] ?? catalog.defaultPriceInCents;
      const commissionBaseInCents = effectivePrices[index] ?? priceInCentsSnapshot;
      const isPrivateOtherPartner =
        professional?.role === ProfessionalRole.PARTNER &&
        Boolean(createdByUserId) &&
        professional.userId !== createdByUserId;

      const commissionRateBps = isPrivateOtherPartner
        ? (professional?.defaultCommissionRateBps ?? 0)
        : (item.commissionRateBpsOverride ??
          professional?.defaultCommissionRateBps ??
          0);

      return {
        serviceId: catalog.id,
        professionalId: professional?.id ?? null,
        serviceNameSnapshot: catalog.name,
        professionalNameSnapshot: professional?.name ?? "Studio Una",
        priceInCentsSnapshot,
        durationMinutesSnapshot:
          item.durationMinutesOverride ?? catalog.defaultDurationMinutes,
        commissionRateBps,
        commissionAmountInCents: calculateCommissionInCents(
          commissionBaseInCents,
          commissionRateBps,
        ),
      };
    });

    const totalDurationMinutes = serviceSnapshots.reduce(
      (sum, item) => sum + item.durationMinutesSnapshot,
      0,
    );
    const subtotalInCents = serviceSnapshots.reduce(
      (sum, item) => sum + item.priceInCentsSnapshot,
      0,
    );
    const totalInCents = calculateAppointmentTotalInCents(
      subtotalInCents,
      input.discountInCents,
    );

    const startsAt = new Date(input.startsAt);
    const endsAt = addMinutes(startsAt, totalDurationMinutes);

    const conflicts = await this.findConflictingAppointments(
      startsAt,
      endsAt,
      requestedProfessionalIds,
    );

    if (conflicts.length > 0 && !input.allowOverlap) {
      throw new AppError(
        "Existe choque de horário para esta profissional. Confirme como encaixe se desejar prosseguir.",
        409,
        "SCHEDULE_CONFLICT",
        {
          conflicts: conflicts.map((conflict) => ({
            id: conflict.id,
            clientName: conflict.client.name,
            startsAt: conflict.startsAt,
            endsAt: conflict.endsAt,
          })),
        },
      );
    }

    return prisma.appointment.create({
      data: {
        clientId: input.clientId,
        createdByUserId: createdByUserId ?? null,
        startsAt,
        endsAt,
        subtotalInCents,
        discountInCents: input.discountInCents,
        totalInCents,
        isSqueezeIn: conflicts.length > 0 && input.allowOverlap,
        notes: input.notes ?? null,
        services: {
          create: serviceSnapshots,
        },
      },
      include: {
        client: true,
        services: true,
        payments: true,
      },
    });
  }

  public async update(id: string, input: UpdateAppointmentBody) {
    const existing = await prisma.appointment.findUnique({
      where: { id },
      include: { services: true },
    });

    if (!existing) {
      throw new AppError(
        "Agendamento não encontrado.",
        404,
        "APPOINTMENT_NOT_FOUND",
      );
    }

    const totalDurationMinutes = existing.services.reduce(
      (sum, item) => sum + item.durationMinutesSnapshot,
      0,
    );
    const professionalIds = [
      ...new Set(
        existing.services
          .map((s) => s.professionalId)
          .filter((pid): pid is string => Boolean(pid)),
      ),
    ];

    const nextStartsAt = input.startsAt
      ? new Date(input.startsAt)
      : existing.startsAt;
    const nextEndsAt = input.startsAt
      ? addMinutes(nextStartsAt, totalDurationMinutes)
      : existing.endsAt;

    let isSqueezeIn = existing.isSqueezeIn;
    if (input.startsAt) {
      const conflicts = await this.findConflictingAppointments(
        nextStartsAt,
        nextEndsAt,
        professionalIds,
        id,
      );
      if (conflicts.length > 0 && !input.allowOverlap) {
        throw new AppError(
          "Existe choque de horário para esta profissional. Confirme como encaixe se desejar prosseguir.",
          409,
          "SCHEDULE_CONFLICT",
          {
            conflicts: conflicts.map((conflict) => ({
              id: conflict.id,
              clientName: conflict.client.name,
              startsAt: conflict.startsAt,
              endsAt: conflict.endsAt,
            })),
          },
        );
      }
      isSqueezeIn = conflicts.length > 0 && input.allowOverlap;
    }

    const nextDiscount = input.discountInCents ?? existing.discountInCents;
    const nextTotal = calculateAppointmentTotalInCents(
      existing.subtotalInCents,
      nextDiscount,
    );

    return prisma.appointment.update({
      where: { id },
      data: {
        startsAt: nextStartsAt,
        endsAt: nextEndsAt,
        discountInCents: nextDiscount,
        totalInCents: nextTotal,
        isSqueezeIn,
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: {
        client: true,
        services: true,
        payments: true,
      },
    });
  }

  public async updateStatus(id: string, status: AppointmentStatus) {
    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(
        "Agendamento não encontrado.",
        404,
        "APPOINTMENT_NOT_FOUND",
      );
    }

    return prisma.appointment.update({
      where: { id },
      data: { status },
      include: {
        client: true,
        services: true,
        payments: true,
      },
    });
  }

  public async markReminderSent(id: string) {
    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(
        "Agendamento não encontrado.",
        404,
        "APPOINTMENT_NOT_FOUND",
      );
    }

    return prisma.appointment.update({
      where: { id },
      data: { reminderSentAt: new Date() },
      select: { id: true, reminderSentAt: true },
    });
  }

  public async remove(id: string): Promise<void> {
    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(
        "Agendamento não encontrado.",
        404,
        "APPOINTMENT_NOT_FOUND",
      );
    }
    await prisma.appointment.delete({ where: { id } });
  }

  private async findConflictingAppointments(
    startsAt: Date,
    endsAt: Date,
    professionalIds: string[],
    ignoreAppointmentId?: string,
  ) {
    const candidates = await prisma.appointment.findMany({
      where: {
        ...(ignoreAppointmentId ? { id: { not: ignoreAppointmentId } } : {}),
        status: { in: ACTIVE_CONFLICT_STATUSES },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
        ...(professionalIds.length > 0
          ? {
              services: {
                some: { professionalId: { in: professionalIds } },
              },
            }
          : {}),
      },
      include: { client: true },
    });

    return candidates.filter((candidate) =>
      hasTimeOverlap(
        { startsAt, endsAt },
        { startsAt: candidate.startsAt, endsAt: candidate.endsAt },
      ),
    );
  }
}
