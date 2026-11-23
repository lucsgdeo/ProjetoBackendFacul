import "dotenv/config";

// Centraliza a leitura das variáveis de ambiente.
// Se alguma variável importante estiver faltando, a API avisa na inicialização.
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;

if (!databaseUrl) {
  throw new Error("A variável DATABASE_URL não foi configurada no arquivo .env");
}

if (!jwtSecret) {
  throw new Error("A variável JWT_SECRET não foi configurada no arquivo .env");
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl,
  jwtSecret,
  jwtExpiresIn: Number(process.env.JWT_EXPIRES_IN ?? 3600),
};
