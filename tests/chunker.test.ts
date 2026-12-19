import { describe, expect, it } from "vitest";
import { chunkDocument, computeEmbedding, EMBEDDING_DIM } from "../src/ingest/chunker.js";

describe("chunkDocument & computeEmbedding", () => {
  it("preserves exact page and paragraph numbers from <!-- page: N --> markers", () => {
    const md = `<!-- page: 1 -->
# Guia de Teste

Primeiro parágrafo da página um sobre redes locais.

Segundo parágrafo da página um sobre switches.

<!-- page: 3 -->
## Roteamento

Primeiro parágrafo da página três sobre OSPF e BGP.`;

    const doc = chunkDocument({ docId: "guia-teste", content: md });

    expect(doc.title).toBe("Guia de Teste");
    expect(doc.pages).toBe(3);
    expect(doc.chunkCount).toBe(3);

    expect(doc.chunks[0].page).toBe(1);
    expect(doc.chunks[0].paragraph).toBe(1);
    expect(doc.chunks[1].page).toBe(1);
    expect(doc.chunks[1].paragraph).toBe(2);
    expect(doc.chunks[2].page).toBe(3);
    expect(doc.chunks[2].paragraph).toBe(1);
    expect(doc.chunks[2].text).toContain("Roteamento:");
  });

  it("paginates plain text without page markers by character threshold", () => {
    const plain = [
      "Parágrafo um sobre algoritmos de ordenação quicksort e mergesort.",
      "Parágrafo dois sobre estruturas de dados em árvores binárias balanceadas.",
      "Parágrafo três sobre complexidade assintótica em notação Big-O.",
    ].join("\n\n");

    const doc = chunkDocument({
      docId: "algoritmos",
      title: "Algoritmos",
      content: plain,
      maxPlainCharsPerPage: 100,
    });

    expect(doc.pages).toBeGreaterThanOrEqual(2);
    expect(doc.chunks.every((c) => c.page >= 1 && c.paragraph >= 1)).toBe(true);
  });

  it("generates deterministic 64-dimensional L2-normalized embeddings", () => {
    const e1 = computeEmbedding("Modelo OSI e camada de transporte TCP");
    const e2 = computeEmbedding("Modelo OSI e camada de transporte TCP");
    const e3 = computeEmbedding("Acessibilidade WCAG contraste mínimo");

    expect(e1).toHaveLength(EMBEDDING_DIM);
    expect(e1).toEqual(e2);
    expect(e1).not.toEqual(e3);

    const norm = Math.sqrt(e1.reduce((acc, v) => acc + v * v, 0));
    expect(norm).toBeCloseTo(1, 3);
  });
});
