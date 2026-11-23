import { Prisma } from "@prisma/client";
import * as auditoriaRepository from "../infrastructure/repositories/auditoriaRepository";

export interface DadosAuditoria {
  usuarioId?: number;
  acao: string;
  entidade: string;
  entidadeId?: string | null;
  detalhes?: Prisma.InputJsonValue;
  ip?: string;
}

// O log de auditoria nunca deve derrubar a operação principal.
// Se der erro, apenas mostramos no console.
export async function registrarAuditoria(dados: DadosAuditoria): Promise<void> {
  try {
    const data: Prisma.LogAuditoriaUncheckedCreateInput = {
      usuarioId: dados.usuarioId ?? null,
      acao: dados.acao,
      entidade: dados.entidade,
      entidadeId: dados.entidadeId ?? null,
    };

    if (dados.detalhes !== undefined) {
      data.detalhes = dados.detalhes;
    }

    if (dados.ip !== undefined) {
      data.ip = dados.ip;
    }

    await auditoriaRepository.registrar(data);
  } catch (erro) {
    console.error("Não foi possível registrar o log de auditoria:", erro);
  }
}

export async function listarAuditoria(page: number, limit: number) {
  const skip = (page - 1) * limit;
  const [total, logs] = await Promise.all([
    auditoriaRepository.contar(),
    auditoriaRepository.listar(skip, limit),
  ]);

  return {
    data: logs,
    paginacao: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}
