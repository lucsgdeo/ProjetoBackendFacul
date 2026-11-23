export function removerSenha<T extends { senhaHash: string }>(
  usuario: T
): Omit<T, "senhaHash"> {
  const { senhaHash, ...usuarioSemSenha } = usuario;
  return usuarioSemSenha;
}
