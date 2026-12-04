import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createPaymentBodySchema,
  listPaymentsQuerySchema,
  paymentParamsSchema,
} from "./payment-schemas.js";
import { PaymentService } from "./payment-service.js";

const paymentService = new PaymentService();

export class PaymentController {
  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { month } = listPaymentsQuerySchema.parse(request.query);
    const result = await paymentService.listByMonth(month);
    return reply.status(200).send(result);
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createPaymentBodySchema.parse(request.body);
    const payment = await paymentService.create(body);
    return reply.status(201).send({ payment });
  }

  public async remove(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = paymentParamsSchema.parse(request.params);
    await paymentService.remove(id);
    return reply.status(204).send();
  }
}
