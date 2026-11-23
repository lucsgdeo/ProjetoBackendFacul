-- Evita produtos com o mesmo nome (erro 409 REGISTRO_DUPLICADO na API).
CREATE UNIQUE INDEX "produtos_nome_key" ON "produtos"("nome");
