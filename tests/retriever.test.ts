import { describe, expect, it } from "vitest";
import { chunkDocument } from "../src/ingest/chunker.js";
import { cosineSimilarity, formatCitation, HybridRetriever } from "../src/rag/retriever.js";

describe("HybridRetriever", () => {
  const docA = chunkDocument({
    docId: "redes",
    title: "Redes de Computadores",
    content: `<!-- page: 1 -->
O protocolo TCP usa aperto de mão em três vias com SYN, SYN-ACK e ACK.

<!-- page: 2 -->
O protocolo DNS traduz nomes de domínio em endereços IPv4 com registros A e IPv6 com AAAA.`,
  });

  const docB = chunkDocument({
    docId: "wcag",
    title: "Acessibilidade WCAG",
    content: `<!-- page: 1 -->
O contraste mínimo da WCAG nível AA exige razão 4,5:1 para texto normal.`,
  });

  const retriever = new HybridRetriever([...docA.chunks, ...docB.chunks]);

  it("ranks the exact matching page first with formatted citation", () => {
    const hits = retriever.retrieve("registros DNS A e AAAA para IPv4 e IPv6");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].chunk.docId).toBe("redes");
    expect(hits[0].chunk.page).toBe(2);
    expect(hits[0].citation.formatted).toBe("[Redes de Computadores, Pág. 2, Parágrafo 1]");
    expect(hits[0].hybridScore).toBeGreaterThan(0.5);
  });

  it("filters retrieval by docId when requested", () => {
    const hits = retriever.retrieve("contraste mínimo WCAG", { docId: "wcag" });
    expect(hits.every((h) => h.chunk.docId === "wcag")).toBe(true);
    expect(hits[0].chunk.page).toBe(1);
  });

  it("assigns very low score to completely unrelated queries", () => {
    const hits = retriever.retrieve("receita de lasanha bolonhesa com queijo parmesão");
    expect(hits[0].hybridScore).toBeLessThan(0.2);
  });

  it("computes cosine similarity and formats citations accurately", () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1, 5);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
    expect(formatCitation({ title: "Apostila", page: 4, paragraph: 2 })).toBe(
      "[Apostila, Pág. 4, Parágrafo 2]"
    );
  });
});
