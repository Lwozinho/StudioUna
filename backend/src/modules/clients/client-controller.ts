import type { FastifyReply, FastifyRequest } from "fastify";
import {
  clientParamsSchema,
  createClientBodySchema,
  listClientsQuerySchema,
  updateClientBodySchema,
} from "./client-schemas.js";
import { ClientService } from "./client-service.js";

const clientService = new ClientService();

export class ClientController {
  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { search } = listClientsQuerySchema.parse(request.query);
    const clients = await clientService.list(search);
    return reply.status(200).send({ clients });
  }

  public async getById(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = clientParamsSchema.parse(request.params);
    const client = await clientService.getByIdWithHistory(id);
    return reply.status(200).send({ client });
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createClientBodySchema.parse(request.body);
    const client = await clientService.create(body);
    return reply.status(201).send({ client });
  }

  public async update(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = clientParamsSchema.parse(request.params);
    const body = updateClientBodySchema.parse(request.body);
    const client = await clientService.update(id, body);
    return reply.status(200).send({ client });
  }

  public async remove(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = clientParamsSchema.parse(request.params);
    await clientService.remove(id);
    return reply.status(204).send();
  }
}
