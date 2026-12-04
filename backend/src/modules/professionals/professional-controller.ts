import type { FastifyReply, FastifyRequest } from "fastify";
import {
  appointmentServiceParamsSchema,
  commissionsQuerySchema,
  createProfessionalBodySchema,
  listProfessionalsQuerySchema,
  markCommissionPaidBodySchema,
  professionalParamsSchema,
  toggleItemCommissionPaidBodySchema,
  updateProfessionalBodySchema,
} from "./professional-schemas.js";
import { ProfessionalService } from "./professional-service.js";

const professionalService = new ProfessionalService();

export class ProfessionalController {
  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { includeInactive } = listProfessionalsQuerySchema.parse(request.query);
    const professionals = await professionalService.list(
      includeInactive,
      request.user?.sub,
    );
    return reply.status(200).send({ professionals });
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createProfessionalBodySchema.parse(request.body);
    const professional = await professionalService.create(body);
    return reply.status(201).send({ professional });
  }

  public async update(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = professionalParamsSchema.parse(request.params);
    const body = updateProfessionalBodySchema.parse(request.body);
    const professional = await professionalService.update(
      id,
      body,
      request.user?.sub,
    );
    return reply.status(200).send({ professional });
  }

  public async commissions(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { month } = commissionsQuerySchema.parse(request.query);
    const report = await professionalService.getMonthlyCommissions(
      month,
      request.user?.sub,
    );
    return reply.status(200).send(report);
  }

  public async markMonthPaid(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = professionalParamsSchema.parse(request.params);
    const { month } = markCommissionPaidBodySchema.parse(request.body ?? {});
    const result = await professionalService.markMonthCommissionsPaid(
      id,
      month,
      request.user?.sub,
    );
    return reply.status(200).send(result);
  }

  public async toggleItemPaid(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { itemId } = appointmentServiceParamsSchema.parse(request.params);
    const { paid } = toggleItemCommissionPaidBodySchema.parse(request.body);
    const item = await professionalService.toggleItemCommissionPaid(
      itemId,
      paid,
      request.user?.sub,
    );
    return reply.status(200).send({ item });
  }
}
