import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../domain/errors/AppError";

// Lê um id da URL e confirma que ele é um número inteiro positivo.
export function lerId(
  valor: string | string[] | undefined,
  nomeDoParametro = "id"
): number {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  const numero = Number(texto);

  if (!Number.isInteger(numero) || numero <= 0) {
    throw new AppError(
      400,
      "PARAMETRO_INVALIDO",
      `O parâmetro ${nomeDoParametro} deve ser um número inteiro positivo.`
    );
  }

  return numero;
}

// Middleware que responde 404 para qualquer rota não encontrada.
export function rotaNaoEncontrada(
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  res.status(404).json({
    error: "ROTA_NAO_ENCONTRADA",
    message: `A rota ${req.method} ${req.originalUrl} não existe.`,
    details: [],
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  });
}
