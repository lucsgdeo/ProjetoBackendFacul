import type { Request, Response } from "express";
import * as pedidoService from "../../application/pedidoService";
import { obterUsuario } from "../middlewares/authMiddleware";
import { lerId } from "../middlewares/validacaoMiddleware";
import {
  atualizarStatusSchema,
  criarPedidoSchema,
  listarPedidosQuerySchema,
  processarPagamentoSchema,
} from "../schemas/pedidoSchemas";

export async function criar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = criarPedidoSchema.parse(req.body);
  const chaveIdempotencia = req.get("Idempotency-Key") ?? undefined;

  const pedido = await pedidoService.criarPedido(
    {
      clienteId: dados.clienteId,
      unidadeId: dados.unidadeId,
      canalPedido: dados.canalPedido,
      formaPagamento: dados.formaPagamento,
      itens: dados.itens,
      pontosFidelidade: dados.pontosFidelidade,
      simularPagamento: dados.simularPagamento,
      observacao: dados.observacao,
    },
    usuario,
    chaveIdempotencia
  );

  res.status(201).json(pedido);
}

export async function listar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const filtros = listarPedidosQuerySchema.parse(req.query);

  const resultado = await pedidoService.listarPedidos(
    {
      canalPedido: filtros.canalPedido,
      status: filtros.status,
      page: filtros.page,
      limit: filtros.limit,
    },
    usuario
  );

  res.json(resultado);
}

export async function buscar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);
  const pedido = await pedidoService.buscarPedidoPorId(id, usuario);

  res.json(pedido);
}

export async function atualizarStatus(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);
  const dados = atualizarStatusSchema.parse(req.body);
  const pedido = await pedidoService.atualizarStatusDoPedido(
    id,
    dados.status,
    usuario
  );

  res.json(pedido);
}

export async function pagar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);
  const dados = processarPagamentoSchema.parse(req.body);
  const pedido = await pedidoService.processarPagamentoDoPedido(
    id,
    usuario,
    dados.simular
  );

  res.json(pedido);
}

export async function buscarPagamento(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);
  const pagamento = await pedidoService.buscarPagamentoDoPedido(id, usuario);

  res.json(pagamento);
}

// Aliases para o recurso /pagamentos/:pedidoId.
export async function pagarPorPedido(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.pedidoId, "pedidoId");
  const dados = processarPagamentoSchema.parse(req.body);
  const pedido = await pedidoService.processarPagamentoDoPedido(
    id,
    usuario,
    dados.simular
  );

  res.json(pedido);
}

export async function buscarPagamentoPorPedido(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.pedidoId, "pedidoId");
  const pagamento = await pedidoService.buscarPagamentoDoPedido(id, usuario);

  res.json(pagamento);
}
