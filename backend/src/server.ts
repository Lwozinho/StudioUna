import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";

async function start(): Promise<void> {
  const app = await buildApp();

  const shutdown = async (): Promise<void> => {
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    console.log(`API Studio Una rodando em http://${env.HOST}:${env.PORT}`);
  } catch (error: unknown) {
    console.error("Falha ao iniciar servidor:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

void start();
