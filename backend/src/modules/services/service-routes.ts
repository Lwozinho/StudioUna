import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { ServiceController } from "./service-controller.js";

const serviceController = new ServiceController();

export async function serviceRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => serviceController.list(request, reply));
  app.post("/", (request, reply) => serviceController.create(request, reply));
  app.patch("/:id", (request, reply) => serviceController.update(request, reply));
}
