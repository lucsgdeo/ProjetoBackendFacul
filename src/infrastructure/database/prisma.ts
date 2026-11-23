import { PrismaClient } from "@prisma/client";

// Uma única instância do Prisma é usada por toda a aplicação.
export const prisma = new PrismaClient();
