import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { PaymentController } from "./payment-controller.js";

const paymentController = new PaymentController();

export async function paymentRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => paymentController.list(request, reply));
  app.post("/", (request, reply) => paymentController.create(request, reply));
  app.delete("/:id", (request, reply) =>
    paymentController.remove(request, reply),
  );
}
