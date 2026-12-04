import type { FastifyReply, FastifyRequest } from "fastify";
import {
  appointmentParamsSchema,
  createAppointmentBodySchema,
  listAppointmentsQuerySchema,
  updateAppointmentBodySchema,
  updateAppointmentStatusBodySchema,
} from "./appointment-schemas.js";
import { AppointmentService } from "./appointment-service.js";

const appointmentService = new AppointmentService();

export class AppointmentController {
  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { date, month, professionalId } = listAppointmentsQuerySchema.parse(
      request.query,
    );
    const result = month
      ? await appointmentService.listByMonth(
          month,
          professionalId,
          request.user?.sub,
        )
      : await appointmentService.listByDate(
          date,
          professionalId,
          request.user?.sub,
        );
    return reply.status(200).send(result);
  }

  public async whatsAppQueue(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { date } = listAppointmentsQuerySchema.parse(request.query);
    const result = await appointmentService.getWhatsAppQueue(date);
    return reply.status(200).send(result);
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createAppointmentBodySchema.parse(request.body);
    const appointment = await appointmentService.create(body, request.user?.sub);
    return reply.status(201).send({ appointment });
  }

  public async update(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = appointmentParamsSchema.parse(request.params);
    const body = updateAppointmentBodySchema.parse(request.body);
    const appointment = await appointmentService.update(id, body);
    return reply.status(200).send({ appointment });
  }

  public async updateStatus(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = appointmentParamsSchema.parse(request.params);
    const { status } = updateAppointmentStatusBodySchema.parse(request.body);
    const appointment = await appointmentService.updateStatus(id, status);
    return reply.status(200).send({ appointment });
  }

  public async markReminderSent(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = appointmentParamsSchema.parse(request.params);
    const result = await appointmentService.markReminderSent(id);
    return reply.status(200).send(result);
  }

  public async remove(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = appointmentParamsSchema.parse(request.params);
    await appointmentService.remove(id);
    return reply.status(204).send();
  }
}
