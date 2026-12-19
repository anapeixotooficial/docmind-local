import { describe, expect, it } from "vitest";
import { chunkDocument } from "../src/ingest/chunker.js";
import { ABSTENTION_MESSAGE, GroundedQAEngine } from "../src/qa/engine.js";
import { HybridRetriever } from "../src/rag/retriever.js";

describe("GroundedQAEngine", () => {
  const doc = chunkDocument({
    docId: "redes",
    title: "Redes de Computadores",
    content: `<!-- page: 4 -->
O HTTPS acrescenta uma camada de criptografia TLS sobre o HTTP, garantindo confidencialidade e integridade por certificados digitais X.509.

<!-- page: 5 -->
O protocolo BGP conecta Sistemas Autônomos na Internet usando vetor de caminho.`,
  });

  const retriever = new HybridRetriever(doc.chunks);
  const engine = new GroundedQAEngine(retriever, { provider: "mock", threshold: 0.30 });

  it("returns grounded answer with exact page and paragraph citation", async () => {
    const res = await engine.ask("Como o HTTPS garante confidencialidade e integridade com TLS?");
    expect(res.abstained).toBe(false);
    expect(res.provider).toBe("mock");
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.citations[0].page).toBe(4);
    expect(res.citations[0].paragraph).toBe(1);
    expect(res.answer).toContain("[Redes de Computadores, Pág. 4, Parágrafo 1]");
  });

  it("abstains without hallucinating when query is out of scope", async () => {
    const res = await engine.ask("Qual é a capital histórica do Império Inca nos Andes?");
    expect(res.abstained).toBe(true);
    expect(res.citations).toEqual([]);
    expect(res.answer).toBe(ABSTENTION_MESSAGE);
  });

  it("abstains safely on empty or whitespace questions", async () => {
    const res = await engine.ask("   ");
    expect(res.abstained).toBe(true);
    expect(res.citations).toEqual([]);
  });

  it("falls back safely to offline grounded synthesis if real LLM endpoint is unreachable", async () => {
    const realEngine = new GroundedQAEngine(retriever, {
      provider: "real",
      apiUrl: "http://127.0.0.1:1/unreachable",
      threshold: 0.30,
    });
    const res = await realEngine.ask("Para que serve o protocolo BGP nos Sistemas Autônomos?");
    expect(res.abstained).toBe(false);
    expect(res.provider).toBe("mock");
    expect(res.citations[0].page).toBe(5);
  });
});
