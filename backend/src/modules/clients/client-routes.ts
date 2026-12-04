import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { ClientController } from "./client-controller.js";

const clientController = new ClientController();

export async function clientRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => clientController.list(request, reply));
  app.get("/:id", (request, reply) => clientController.getById(request, reply));
  app.post("/", (request, reply) => clientController.create(request, reply));
  app.patch("/:id", (request, reply) => clientController.update(request, reply));
  app.delete("/:id", (request, reply) => clientController.remove(request, reply));
}
