import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";

export class CatalogService {
  public async list(includeInactive = false) {
    return prisma.service.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });
  }

  public async create(input: {
    name: string;
    defaultPriceInCents: number;
    defaultDurationMinutes: number;
  }) {
    const existing = await prisma.service.findUnique({
      where: { name: input.name.trim() },
    });

    if (existing) {
      throw new AppError(
        "Já existe um procedimento cadastrado com este nome.",
        409,
        "SERVICE_NAME_ALREADY_EXISTS",
      );
    }

    return prisma.service.create({
      data: {
        name: input.name.trim(),
        defaultPriceInCents: input.defaultPriceInCents,
        defaultDurationMinutes: input.defaultDurationMinutes,
      },
    });
  }

  public async update(
    id: string,
    input: {
      name?: string;
      defaultPriceInCents?: number;
      defaultDurationMinutes?: number;
      isActive?: boolean;
    },
  ) {
    const existing = await prisma.service.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Procedimento não encontrado.", 404, "SERVICE_NOT_FOUND");
    }

    if (input.name && input.name.trim() !== existing.name) {
      const duplicate = await prisma.service.findUnique({
        where: { name: input.name.trim() },
      });
      if (duplicate) {
        throw new AppError(
          "Já existe outro procedimento com este nome.",
          409,
          "SERVICE_NAME_ALREADY_EXISTS",
        );
      }
    }

    return prisma.service.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.defaultPriceInCents !== undefined
          ? { defaultPriceInCents: input.defaultPriceInCents }
          : {}),
        ...(input.defaultDurationMinutes !== undefined
          ? { defaultDurationMinutes: input.defaultDurationMinutes }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }
}
