import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { SettingsController } from "./settings-controller.js";

const settingsController = new SettingsController();

export async function settingsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => settingsController.get(request, reply));
  app.patch("/", (request, reply) => settingsController.update(request, reply));
}
