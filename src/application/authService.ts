import { RoleUsuario } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../domain/errors/AppError";
import * as usuarioRepository from "../infrastructure/repositories/usuarioRepository";
import { registrarAuditoria } from "./auditoriaService";
import { removerSenha } from "./usuarioResposta";

export interface DadosRegistro {
  nome: string;
  email: string;
  senha: string;
  consentimentoLgpd: boolean;
  consentimentoFidelidade: boolean;
}

export async function registrarCliente(dados: DadosRegistro) {
  if (!dados.consentimentoLgpd) {
    throw new AppError(
      422,
      "CONSENTIMENTO_LGPD_OBRIGATORIO",
      "O consentimento para tratamento de dados pessoais é obrigatório."
    );
  }

  const usuarioComMesmoEmail = await usuarioRepository.buscarPorEmail(dados.email);

  if (usuarioComMesmoEmail) {
    throw new AppError(
      409,
      "EMAIL_JA_CADASTRADO",
      "Já existe um usuário cadastrado com este e-mail."
    );
  }

  const senhaHash = await hash(dados.senha, 10);

  const usuario = await usuarioRepository.criarUsuario({
    nome: dados.nome,
    email: dados.email,
    senhaHash,
    role: RoleUsuario.CLIENTE,
    consentimentoLgpd: true,
    consentimentoLgpdEm: new Date(),
    consentimentoFidelidade: dados.consentimentoFidelidade,
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "USUARIO_CADASTRADO",
    entidade: "Usuario",
    entidadeId: String(usuario.id),
    detalhes: {
      email: usuario.email,
      consentimentoFidelidade: usuario.consentimentoFidelidade,
    },
  });

  return removerSenha(usuario);
}

export async function login(email: string, senha: string) {
  const usuario = await usuarioRepository.buscarPorEmail(email);

  if (!usuario || !usuario.ativo) {
    throw new AppError(
      401,
      "CREDENCIAIS_INVALIDAS",
      "E-mail ou senha inválidos."
    );
  }

  const senhaCorreta = await compare(senha, usuario.senhaHash);

  if (!senhaCorreta) {
    throw new AppError(
      401,
      "CREDENCIAIS_INVALIDAS",
      "E-mail ou senha inválidos."
    );
  }

  const accessToken = jwt.sign(
    {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "LOGIN_REALIZADO",
    entidade: "Usuario",
    entidadeId: String(usuario.id),
  });

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn: env.jwtExpiresIn,
    user: removerSenha(usuario),
  };
}
