import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { ExpenseController } from "./expense-controller.js";

const expenseController = new ExpenseController();

export async function expenseRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", ensureAuthenticated);

  app.get("/categories", (request, reply) =>
    expenseController.listCategories(request, reply),
  );
  app.post("/categories", (request, reply) =>
    expenseController.createCategory(request, reply),
  );
  app.get("/", (request, reply) => expenseController.list(request, reply));
  app.post("/", (request, reply) => expenseController.create(request, reply));
  app.delete("/:id", (request, reply) =>
    expenseController.remove(request, reply),
  );
}
