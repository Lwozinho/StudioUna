import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { normalizeBrazilPhone } from "../../utils/whatsapp.js";

export interface ClientSummaryDto {
  id: string;
  name: string;
  phone: string;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  appointmentsCount: number;
  createdAt: Date;
}

export interface CreateClientInput {
  name: string;
  phone: string;
  birthDay?: number | null;
  birthMonth?: number | null;
  birthYear?: number | null;
}

export interface UpdateClientInput {
  name?: string;
  phone?: string;
  birthDay?: number | null;
  birthMonth?: number | null;
  birthYear?: number | null;
}

export class ClientService {
  public async list(search?: string): Promise<ClientSummaryDto[]> {
    const normalizedSearch = search?.trim();
    const digitsOnly = normalizedSearch?.replace(/\D/g, "");

    const clients = await prisma.client.findMany({
      where: normalizedSearch
        ? {
            OR: [
              { name: { contains: normalizedSearch, mode: "insensitive" } },
              ...(digitsOnly
                ? [{ phone: { contains: digitsOnly } }]
                : []),
            ],
          }
        : undefined,
      include: {
        _count: { select: { appointments: true } },
      },
      orderBy: { name: "asc" },
    });

    return clients.map((client) => ({
      id: client.id,
      name: client.name,
      phone: client.phone,
      birthDay: client.birthDay,
      birthMonth: client.birthMonth,
      birthYear: client.birthYear,
      appointmentsCount: client._count.appointments,
      createdAt: client.createdAt,
    }));
  }

  public async getByIdWithHistory(id: string) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        appointments: {
          orderBy: { startsAt: "desc" },
          include: {
            services: true,
            payments: { orderBy: { paidAt: "asc" } },
          },
        },
      },
    });

    if (!client) {
      throw new AppError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    const totalSpentInCents = client.appointments.reduce((acc, appointment) => {
      const paidInAppointment = appointment.payments.reduce(
        (sum, payment) => sum + payment.grossAmountInCents,
        0,
      );
      return acc + paidInAppointment;
    }, 0);

    return {
      id: client.id,
      name: client.name,
      phone: client.phone,
      birthDay: client.birthDay,
      birthMonth: client.birthMonth,
      birthYear: client.birthYear,
      createdAt: client.createdAt,
      totalSpentInCents,
      appointments: client.appointments,
    };
  }

  public async create(input: CreateClientInput) {
    const normalizedPhone = normalizeBrazilPhone(input.phone);

    const existing = await prisma.client.findUnique({
      where: { phone: normalizedPhone },
    });

    if (existing) {
      throw new AppError(
        "Já existe uma cliente cadastrada com este número de WhatsApp.",
        409,
        "CLIENT_PHONE_ALREADY_EXISTS",
      );
    }

    return prisma.client.create({
      data: {
        name: input.name.trim(),
        phone: normalizedPhone,
        birthDay: input.birthDay ?? null,
        birthMonth: input.birthMonth ?? null,
        birthYear: input.birthYear ?? null,
      },
    });
  }

  public async update(id: string, data: UpdateClientInput) {
    const existingClient = await prisma.client.findUnique({ where: { id } });
    if (!existingClient) {
      throw new AppError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    const normalizedPhone = data.phone
      ? normalizeBrazilPhone(data.phone)
      : undefined;

    if (normalizedPhone && normalizedPhone !== existingClient.phone) {
      const phoneOwner = await prisma.client.findUnique({
        where: { phone: normalizedPhone },
      });
      if (phoneOwner) {
        throw new AppError(
          "Já existe outra cliente cadastrada com este número de WhatsApp.",
          409,
          "CLIENT_PHONE_ALREADY_EXISTS",
        );
      }
    }

    return prisma.client.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
        ...(data.birthDay !== undefined ? { birthDay: data.birthDay } : {}),
        ...(data.birthMonth !== undefined
          ? { birthMonth: data.birthMonth }
          : {}),
        ...(data.birthYear !== undefined ? { birthYear: data.birthYear } : {}),
      },
    });
  }

  public async remove(id: string): Promise<void> {
    const client = await prisma.client.findUnique({
      where: { id },
      include: { _count: { select: { appointments: true } } },
    });

    if (!client) {
      throw new AppError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    if (client._count.appointments > 0) {
      throw new AppError(
        "Não é possível excluir cliente com histórico de atendimentos.",
        409,
        "CLIENT_HAS_APPOINTMENTS",
      );
    }

    await prisma.client.delete({ where: { id } });
  }
}
