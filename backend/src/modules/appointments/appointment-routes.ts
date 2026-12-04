import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { AppointmentController } from "./appointment-controller.js";

const appointmentController = new AppointmentController();

export async function appointmentRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/", (request, reply) => appointmentController.list(request, reply));
  app.get("/whatsapp-queue", (request, reply) =>
    appointmentController.whatsAppQueue(request, reply),
  );
  app.post("/", (request, reply) =>
    appointmentController.create(request, reply),
  );
  app.patch("/:id", (request, reply) =>
    appointmentController.update(request, reply),
  );
  app.patch("/:id/status", (request, reply) =>
    appointmentController.updateStatus(request, reply),
  );
  app.patch("/:id/reminder-sent", (request, reply) =>
    appointmentController.markReminderSent(request, reply),
  );
  app.delete("/:id", (request, reply) =>
    appointmentController.remove(request, reply),
  );
}
