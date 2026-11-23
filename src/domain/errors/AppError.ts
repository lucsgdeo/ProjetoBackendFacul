export interface DetalheErro {
  field?: string;
  issue: string;
}

// Erro usado quando a própria regra de negócio quer devolver uma resposta
// com status HTTP e código de erro específicos.
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: DetalheErro[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: DetalheErro[] = []
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
