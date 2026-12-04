import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createServiceBodySchema,
  listServicesQuerySchema,
  serviceParamsSchema,
  updateServiceBodySchema,
} from "./service-schemas.js";
import { CatalogService } from "./service-service.js";

const catalogService = new CatalogService();

export class ServiceController {
  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { includeInactive } = listServicesQuerySchema.parse(request.query);
    const services = await catalogService.list(includeInactive);
    return reply.status(200).send({ services });
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createServiceBodySchema.parse(request.body);
    const service = await catalogService.create(body);
    return reply.status(201).send({ service });
  }

  public async update(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = serviceParamsSchema.parse(request.params);
    const body = updateServiceBodySchema.parse(request.body);
    const service = await catalogService.update(id, body);
    return reply.status(200).send({ service });
  }
}
