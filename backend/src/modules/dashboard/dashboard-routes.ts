import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { DashboardController } from "./dashboard-controller.js";

const dashboardController = new DashboardController();

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/summary", (request, reply) =>
    dashboardController.summary(request, reply),
  );
  app.get("/export-csv", (request, reply) =>
    dashboardController.exportCsv(request, reply),
  );
}
