import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { ProfessionalController } from "./professional-controller.js";

const professionalController = new ProfessionalController();

export async function professionalRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => professionalController.list(request, reply));
  app.post("/", (request, reply) =>
    professionalController.create(request, reply),
  );
  app.patch("/:id", (request, reply) =>
    professionalController.update(request, reply),
  );
  app.get("/commissions", (request, reply) =>
    professionalController.commissions(request, reply),
  );
  app.post("/:id/commissions/mark-paid", (request, reply) =>
    professionalController.markMonthPaid(request, reply),
  );
  app.patch("/commissions/items/:itemId", (request, reply) =>
    professionalController.toggleItemPaid(request, reply),
  );
}
