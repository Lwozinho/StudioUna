import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { env } from "./config/env.js";
import { globalErrorHandler } from "./errors/error-handler.js";
import { appointmentRoutes } from "./modules/appointments/appointment-routes.js";
import { authRoutes } from "./modules/auth/auth-routes.js";
import { clientRoutes } from "./modules/clients/client-routes.js";
import { dashboardRoutes } from "./modules/dashboard/dashboard-routes.js";
import { expenseRoutes } from "./modules/expenses/expense-routes.js";
import { paymentRoutes } from "./modules/payments/payment-routes.js";
import { professionalRoutes } from "./modules/professionals/professional-routes.js";
import { serviceRoutes } from "./modules/services/service-routes.js";
import { settingsRoutes } from "./modules/settings/settings-routes.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === "development",
    trustProxy: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
    errorResponseBuilder: (_request, context) => ({
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: `Muitas requisições em pouco tempo. Tente novamente em ${context.after}.`,
      },
    }),
  });

  await app.register(jwt, {
    secret: env.JWT_SECRET,
  });

  app.setErrorHandler(globalErrorHandler);

  app.get("/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(professionalRoutes, { prefix: "/api/professionals" });
  await app.register(clientRoutes, { prefix: "/api/clients" });
  await app.register(serviceRoutes, { prefix: "/api/services" });
  await app.register(appointmentRoutes, { prefix: "/api/appointments" });
  await app.register(paymentRoutes, { prefix: "/api/payments" });
  await app.register(expenseRoutes, { prefix: "/api/expenses" });
  await app.register(dashboardRoutes, { prefix: "/api/dashboard" });
  await app.register(settingsRoutes, { prefix: "/api/settings" });

  return app;
}
