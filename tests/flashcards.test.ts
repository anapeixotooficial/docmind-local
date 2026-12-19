import { describe, expect, it } from "vitest";
import { chunkDocument } from "../src/ingest/chunker.js";
import { generateStudyDeck } from "../src/study/flashcards.js";

describe("generateStudyDeck (flashcards & quiz)", () => {
  const doc = chunkDocument({
    docId: "wcag",
    title: "Guia WCAG 2.2",
    content: `<!-- page: 1 -->
As WCAG estruturam seus critérios em quatro princípios fundamentais conhecidos pela sigla POUR.

<!-- page: 2 -->
O critério de contraste mínimo da WCAG 2.2 exige razão de pelo menos 4,5:1 para texto normal.

<!-- page: 3 -->
O critério 2.5.8 da WCAG 2.2 estabelece área mínima de 24 por 24 pixels CSS para alvos clicáveis.

<!-- page: 4 -->
O critério 3.3.8 de Autenticação Acessível proíbe testes cognitivos difíceis durante o login.`,
  });

  it("generates flashcards and quiz items where every item carries an exact page citation", () => {
    const deck = generateStudyDeck(doc.chunks, { docId: "wcag", count: 4 });

    expect(deck.docId).toBe("wcag");
    expect(deck.flashcards).toHaveLength(4);
    expect(deck.quiz).toHaveLength(4);

    for (const card of deck.flashcards) {
      expect(card.front.length).toBeGreaterThan(10);
      expect(card.back).toContain(card.citation.formatted);
      expect(card.citation.page).toBeGreaterThanOrEqual(1);
      expect(card.citation.paragraph).toBeGreaterThanOrEqual(1);
    }

    for (const q of deck.quiz) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.explanation).toContain(q.citation.formatted);
    }
  });

  it("returns empty deck when no chunks match the requested docId", () => {
    const deck = generateStudyDeck(doc.chunks, { docId: "inexistente" });
    expect(deck.flashcards).toEqual([]);
    expect(deck.quiz).toEqual([]);
  });
});
