import type { FastifyInstance } from "fastify";
import { ensureAuthenticated } from "../../middlewares/ensure-authenticated.js";
import { AuthController } from "./auth-controller.js";

const authController = new AuthController();

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    "/login",
    {
      config: {
        rateLimit: {
          max: 8,
          timeWindow: "15 minutes",
        },
      },
    },
    (request, reply) => authController.login(request, reply),
  );
  app.post("/refresh", (request, reply) =>
    authController.refresh(request, reply),
  );
  app.post("/logout", (request, reply) => authController.logout(request, reply));
  app.get("/me", { preHandler: [ensureAuthenticated] }, (request, reply) =>
    authController.me(request, reply),
  );
  app.patch(
    "/password",
    { preHandler: [ensureAuthenticated] },
    (request, reply) => authController.changePassword(request, reply),
  );
}
