import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("DocMind Local HTTP API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildServer({ loadSamples: true, provider: "mock", threshold: 0.30 });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves the dark-mode pt-BR Web Study UI at GET /", async () => {
    const res = await app.inject({ method: "GET", url: "/" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.body).toContain("DocMind Local");
    expect(res.body).toContain("Perguntar com Citação");
  });

  it("returns health status with pre-loaded sample documents", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe("ok");
    expect(body.offline).toBe(true);
    expect(body.documents).toBeGreaterThanOrEqual(2);
    expect(body.chunks).toBeGreaterThan(20);
  });

  it("answers in-scope questions with exact page citations and abstains on out-of-scope", async () => {
    const okRes = await app.inject({
      method: "POST",
      url: "/api/v1/ask",
      payload: { question: "Qual a razão de contraste mínima na WCAG 2.2 nível AA?" },
    });
    expect(okRes.statusCode).toBe(200);
    const okBody = okRes.json();
    expect(okBody.abstained).toBe(false);
    expect(okBody.citations[0].docId).toBe("acessibilidade-wcag");
    expect(okBody.citations[0].page).toBe(2);

    const outRes = await app.inject({
      method: "POST",
      url: "/api/v1/ask",
      payload: { question: "Qual a receita de pão de queijo mineiro?" },
    });
    expect(outRes.statusCode).toBe(200);
    const outBody = outRes.json();
    expect(outBody.abstained).toBe(true);
    expect(outBody.citations).toEqual([]);
  });

  it("supports ingesting, querying, generating flashcards, and deleting a custom document", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/documents",
      payload: {
        docId: "banco-dados-teste",
        title: "Banco de Dados Relacional",
        content:
          "<!-- page: 1 -->\n# Banco de Dados Relacional\n\nA Terceira Forma Normal (3FN) elimina dependências transitivas entre atributos não-chave em tabelas relacionais.",
      },
    });
    expect(createRes.statusCode).toBe(201);
    expect(createRes.json().document.pages).toBe(1);

    const askRes = await app.inject({
      method: "POST",
      url: "/api/v1/ask",
      payload: {
        question: "O que elimina a Terceira Forma Normal (3FN) em tabelas relacionais?",
        docId: "banco-dados-teste",
      },
    });
    expect(askRes.statusCode).toBe(200);
    expect(askRes.json().abstained).toBe(false);
    expect(askRes.json().citations[0].formatted).toBe(
      "[Banco de Dados Relacional, Pág. 1, Parágrafo 1]"
    );

    const fcRes = await app.inject({
      method: "POST",
      url: "/api/v1/flashcards",
      payload: { docId: "banco-dados-teste", count: 1 },
    });
    expect(fcRes.statusCode).toBe(200);
    expect(fcRes.json().flashcards).toHaveLength(1);

    const delRes = await app.inject({
      method: "DELETE",
      url: "/api/v1/documents/banco-dados-teste",
    });
    expect(delRes.statusCode).toBe(200);
    expect(delRes.json().deleted).toBe(true);
  });

  it("rejects invalid payloads with HTTP 400", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/documents",
      payload: { docId: "bad id!", content: "short" },
    });
    expect(res.statusCode).toBe(400);
  });
});
