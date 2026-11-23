import express from "express";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./api/docs/openapi";
import { tratarErros } from "./api/middlewares/errorMiddleware";
import { rotaNaoEncontrada } from "./api/middlewares/validacaoMiddleware";
import { rotas } from "./api/routes";

export const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

// Log simples de cada requisição. Ajuda a acompanhar o fluxo durante a
// apresentação do trabalho.
app.use((req, res, next) => {
  const inicio = Date.now();

  res.on("finish", () => {
    const duracao = Date.now() - inicio;
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${duracao}ms)`);
  });

  next();
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", servico: "raizes-do-nordeste-api" });
});

// Documentação interativa (Swagger) e o JSON OpenAPI.
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.get("/docs.json", (_req, res) => {
  res.json(openapi);
});

app.use(rotas);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
