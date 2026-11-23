import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../../domain/errors/AppError";
import type { DetalheErro } from "../../domain/errors/AppError";

// Todas as respostas de erro da API passam por aqui.
// O formato é sempre o mesmo pedido no trabalho:
// { error, message, details, timestamp, path }
export const tratarErros: ErrorRequestHandler = (erro, req, res, _next) => {
  let statusCode = 500;
  let codigo = "ERRO_INTERNO";
  let mensagem = "Ocorreu um erro inesperado no servidor.";
  let detalhes: DetalheErro[] = [];

  if (erro instanceof AppError) {
    statusCode = erro.statusCode;
    codigo = erro.code;
    mensagem = erro.message;
    detalhes = erro.details;
  } else if (erro instanceof ZodError) {
    statusCode = 400;
    codigo = "DADOS_INVALIDOS";
    mensagem = "Os dados enviados estão inválidos.";
    detalhes = erro.issues.map((issue) => {
      const campo = issue.path.join(".");
      return campo ? { field: campo, issue: issue.message } : { issue: issue.message };
    });
  } else if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    if (erro.code === "P2002") {
      statusCode = 409;
      codigo = "REGISTRO_DUPLICADO";
      mensagem = "Já existe um registro com estes dados.";
    } else if (erro.code === "P2025") {
      statusCode = 404;
      codigo = "REGISTRO_NAO_ENCONTRADO";
      mensagem = "O registro informado não foi encontrado.";
    }
  } else if (
    erro instanceof SyntaxError &&
    "body" in erro
  ) {
    // JSON mal formatado enviado no corpo da requisição.
    statusCode = 400;
    codigo = "JSON_INVALIDO";
    mensagem = "O corpo da requisição não é um JSON válido.";
  }

  if (statusCode >= 500) {
    console.error("Erro não tratado:", erro);
  }

  res.status(statusCode).json({
    error: codigo,
    message: mensagem,
    details: detalhes,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  });
};
