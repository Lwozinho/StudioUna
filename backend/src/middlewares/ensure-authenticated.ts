import type { FastifyRequest } from "fastify";
import { AppError } from "../errors/app-error.js";

export async function ensureAuthenticated(request: FastifyRequest): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    throw new AppError(
      "Sessão expirada ou token inválido. Faça login novamente.",
      401,
      "UNAUTHORIZED",
    );
  }
}
