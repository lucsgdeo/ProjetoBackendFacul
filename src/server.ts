import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./infrastructure/database/prisma";

const servidor = app.listen(env.port, () => {
  console.log(`API rodando em http://localhost:${env.port}`);
  console.log(`Swagger em http://localhost:${env.port}/docs`);
});

// Fecha o servidor e a conexão com o banco quando o processo é encerrado.
async function encerrar(): Promise<void> {
  console.log("Encerrando a API...");

  servidor.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
