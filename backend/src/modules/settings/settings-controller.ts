import type { FastifyReply, FastifyRequest } from "fastify";
import { updateSettingsBodySchema } from "./settings-schemas.js";
import { SettingsService } from "./settings-service.js";

const settingsService = new SettingsService();

export class SettingsController {
  public async get(
    _request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const settings = await settingsService.getSettings();
    return reply.status(200).send({ settings });
  }

  public async update(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = updateSettingsBodySchema.parse(request.body);
    const settings = await settingsService.updateSettings(body);
    return reply.status(200).send({ settings });
  }
}
