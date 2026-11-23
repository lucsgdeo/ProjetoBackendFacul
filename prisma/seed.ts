import { PrismaClient, RoleUsuario } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed do banco...");

  const senhaCliente = await bcrypt.hash("Cliente@123", 10);
  const senhaAtendente = await bcrypt.hash("Atendente@123", 10);
  const senhaCozinha = await bcrypt.hash("Cozinha@123", 10);
  const senhaGerente = await bcrypt.hash("Gerente@123", 10);

  const usuarios = [
    {
      nome: "Maria Cliente",
      email: "cliente@raizes.com",
      senhaHash: senhaCliente,
      role: RoleUsuario.CLIENTE,
      consentimentoLgpd: true,
      consentimentoLgpdEm: new Date(),
      consentimentoFidelidade: true,
    },
    {
      nome: "Ana Atendente",
      email: "atendente@raizes.com",
      senhaHash: senhaAtendente,
      role: RoleUsuario.ATENDENTE,
      consentimentoLgpd: true,
      consentimentoLgpdEm: new Date(),
      consentimentoFidelidade: false,
    },
    {
      nome: "Carlos Cozinha",
      email: "cozinha@raizes.com",
      senhaHash: senhaCozinha,
      role: RoleUsuario.COZINHA,
      consentimentoLgpd: true,
      consentimentoLgpdEm: new Date(),
      consentimentoFidelidade: false,
    },
    {
      nome: "Gabriela Gerente",
      email: "gerente@raizes.com",
      senhaHash: senhaGerente,
      role: RoleUsuario.GERENTE,
      consentimentoLgpd: true,
      consentimentoLgpdEm: new Date(),
      consentimentoFidelidade: false,
    },
  ];

  for (const usuario of usuarios) {
    await prisma.usuario.upsert({
      where: { email: usuario.email },
      update: {
        nome: usuario.nome,
        senhaHash: usuario.senhaHash,
        role: usuario.role,
        consentimentoLgpd: usuario.consentimentoLgpd,
        consentimentoLgpdEm: usuario.consentimentoLgpdEm,
        consentimentoFidelidade: usuario.consentimentoFidelidade,
        ativo: true,
      },
      create: usuario,
    });
  }

  const unidades = [
    {
      id: 1,
      nome: "Raízes do Nordeste - Recife Centro",
      cidade: "Recife",
      endereco: "Rua da Aurora, 100",
    },
    {
      id: 2,
      nome: "Raízes do Nordeste - Boa Viagem",
      cidade: "Recife",
      endereco: "Av. Conselheiro Aguiar, 2000",
    },
    {
      id: 3,
      nome: "Raízes do Nordeste - Caruaru",
      cidade: "Caruaru",
      endereco: "Rua Duque de Caxias, 350",
    },
  ];

  for (const unidade of unidades) {
    await prisma.unidade.upsert({
      where: { id: unidade.id },
      update: {
        nome: unidade.nome,
        cidade: unidade.cidade,
        endereco: unidade.endereco,
        ativo: true,
      },
      create: unidade,
    });
  }

  const produtos = [
    {
      id: 1,
      nome: "Tapioca de Carne de Sol",
      descricao: "Tapioca recheada com carne de sol e queijo coalho.",
      preco: 24.9,
    },
    {
      id: 2,
      nome: "Cuscuz Recheado",
      descricao: "Cuscuz nordestino com ovo, queijo e manteiga de garrafa.",
      preco: 19.9,
    },
    {
      id: 3,
      nome: "Bolo de Macaxeira",
      descricao: "Fatia de bolo de macaxeira com coco.",
      preco: 12.5,
    },
    {
      id: 4,
      nome: "Suco de Cajá",
      descricao: "Suco natural de cajá, 300 ml.",
      preco: 9.9,
    },
    {
      id: 5,
      nome: "Café com Leite",
      descricao: "Café passado na hora com leite quente.",
      preco: 7.5,
    },
    {
      id: 6,
      nome: "Cartola",
      descricao: "Banana, queijo, canela e açúcar.",
      preco: 15.0,
    },
  ];

  for (const produto of produtos) {
    await prisma.produto.upsert({
      where: { id: produto.id },
      update: {
        nome: produto.nome,
        descricao: produto.descricao,
        preco: produto.preco,
        ativo: true,
      },
      create: produto,
    });
  }

  const estoques = [
    { unidadeId: 1, produtoId: 1, quantidade: 50 },
    { unidadeId: 1, produtoId: 2, quantidade: 40 },
    { unidadeId: 1, produtoId: 3, quantidade: 30 },
    { unidadeId: 1, produtoId: 4, quantidade: 60 },
    { unidadeId: 1, produtoId: 5, quantidade: 100 },
    { unidadeId: 1, produtoId: 6, quantidade: 20 },
    { unidadeId: 2, produtoId: 1, quantidade: 20 },
    { unidadeId: 2, produtoId: 2, quantidade: 15 },
    { unidadeId: 2, produtoId: 3, quantidade: 0 },
    { unidadeId: 2, produtoId: 4, quantidade: 30 },
    { unidadeId: 2, produtoId: 5, quantidade: 50 },
    { unidadeId: 2, produtoId: 6, quantidade: 10 },
    { unidadeId: 3, produtoId: 1, quantidade: 10 },
    { unidadeId: 3, produtoId: 2, quantidade: 10 },
    { unidadeId: 3, produtoId: 3, quantidade: 10 },
    { unidadeId: 3, produtoId: 4, quantidade: 10 },
    { unidadeId: 3, produtoId: 5, quantidade: 10 },
    { unidadeId: 3, produtoId: 6, quantidade: 5 },
  ];

  for (const estoque of estoques) {
    await prisma.estoque.upsert({
      where: {
        unidadeId_produtoId: {
          unidadeId: estoque.unidadeId,
          produtoId: estoque.produtoId,
        },
      },
      update: { quantidade: estoque.quantidade },
      create: estoque,
    });
  }

  const agora = new Date();
  const daquiUmMes = new Date();
  daquiUmMes.setDate(daquiUmMes.getDate() + 30);

  await prisma.promocao.upsert({
    where: { id: 1 },
    update: {
      nome: "Semana da Tapioca",
      percentual: 10,
      unidadeId: 1,
      produtoId: 1,
      ativo: true,
      inicio: agora,
      fim: daquiUmMes,
    },
    create: {
      id: 1,
      nome: "Semana da Tapioca",
      percentual: 10,
      unidadeId: 1,
      produtoId: 1,
      ativo: true,
      inicio: agora,
      fim: daquiUmMes,
    },
  });

  await prisma.promocao.upsert({
    where: { id: 2 },
    update: {
      nome: "Cuscuz em promoção",
      percentual: 15,
      unidadeId: null,
      produtoId: 2,
      ativo: true,
      inicio: agora,
      fim: daquiUmMes,
    },
    create: {
      id: 2,
      nome: "Cuscuz em promoção",
      percentual: 15,
      unidadeId: null,
      produtoId: 2,
      ativo: true,
      inicio: agora,
      fim: daquiUmMes,
    },
  });

  // As unidades, produtos e promoções acima foram criados com ids fixos
  // para deixar os testes previsíveis. O PostgreSQL não avança a sequence
  // sozinho nesse caso, então ajustamos o próximo id manualmente.
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('unidades', 'id'),
                  COALESCE((SELECT MAX(id) FROM unidades), 1))
  `;
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('produtos', 'id'),
                  COALESCE((SELECT MAX(id) FROM produtos), 1))
  `;
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('promocoes', 'id'),
                  COALESCE((SELECT MAX(id) FROM promocoes), 1))
  `;

  console.log("Seed finalizado.");
  console.log("Usuários de teste:");
  console.log("  cliente@raizes.com / Cliente@123");
  console.log("  atendente@raizes.com / Atendente@123");
  console.log("  cozinha@raizes.com / Cozinha@123");
  console.log("  gerente@raizes.com / Gerente@123");
}

main()
  .catch((erro) => {
    console.error("Erro no seed:", erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
