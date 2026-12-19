import { formatCitation } from "../rag/retriever.js";
import type { Citation, DocumentChunk, Flashcard, QuizQuestion, StudyDeck } from "../types.js";

export interface GenerateStudyOptions {
  docId?: string;
  count?: number;
}

function makeCitation(chunk: DocumentChunk): Citation {
  return {
    docId: chunk.docId,
    title: chunk.title,
    page: chunk.page,
    paragraph: chunk.paragraph,
    formatted: formatCitation(chunk),
    excerpt: chunk.text.length > 200 ? `${chunk.text.slice(0, 197).trim()}...` : chunk.text,
    score: 1,
  };
}

function extractFirstSentence(text: string): string {
  const match = text.match(/^(.+?[.!?])(\s|$)/);
  return match ? match[1].trim() : text.trim();
}

function extractSubjectAndPredicate(sentence: string): { subject: string; predicate: string } | null {
  // Strip optional leading heading prefix "Heading: ..."
  const withoutHeading = sentence.includes(": ")
    ? sentence.slice(sentence.indexOf(": ") + 2).trim()
    : sentence.trim();

  const verbPatterns = [
    /\s+(é|são|divide|trata|organiza|opera|funciona|assegura|estruturam|exige|estabelece|permite|determina|criam|buscam|combina|torna|acrescenta|monitora|encaminham|utiliza|traduz|ajusta)\s+/i,
  ];

  for (const regex of verbPatterns) {
    const match = withoutHeading.match(regex);
    if (match && match.index !== undefined && match.index >= 4 && match.index <= 85) {
      const subject = withoutHeading.slice(0, match.index).trim();
      const predicate = withoutHeading.slice(match.index).trim();
      if (subject.length >= 4 && predicate.length >= 15) {
        return { subject, predicate };
      }
    }
  }

  return null;
}

function buildFlashcardFromChunk(chunk: DocumentChunk, index: number): Flashcard {
  const firstSentence = extractFirstSentence(chunk.text);
  const parsed = extractSubjectAndPredicate(firstSentence);
  const citation = makeCitation(chunk);

  let front: string;
  if (parsed) {
    front = `De acordo com "${chunk.title}" (Pág. ${chunk.page}), o que define ou caracteriza "${parsed.subject}"?`;
  } else {
    const heading = chunk.text.includes(": ")
      ? chunk.text.slice(0, chunk.text.indexOf(": ")).trim()
      : `o conceito da Pág. ${chunk.page}, Parágrafo ${chunk.paragraph}`;
    front = `Explique o conceito abordado em "${heading}" segundo "${chunk.title}" (Pág. ${chunk.page}).`;
  }

  const back = `${chunk.text} ${citation.formatted}`;

  return {
    id: `fc-${chunk.docId}-${chunk.page}-${chunk.paragraph}-${index + 1}`,
    front,
    back,
    citation,
  };
}

function shortenOption(text: string, maxLen = 150): string {
  const cleaned = text.includes(": ") ? text.slice(text.indexOf(": ") + 2).trim() : text.trim();
  const first = extractFirstSentence(cleaned);
  if (first.length <= maxLen) return first;
  return `${first.slice(0, maxLen - 3).trim()}...`;
}

function buildQuizFromChunks(selected: DocumentChunk[], allChunks: DocumentChunk[]): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  for (let i = 0; i < selected.length; i++) {
    const target = selected[i];
    const citation = makeCitation(target);
    const firstSentence = extractFirstSentence(target.text);
    const parsed = extractSubjectAndPredicate(firstSentence);

    const correctOption = shortenOption(target.text);

    // Pick 3 distinct distractors from other chunks
    const distractorPool = allChunks.filter((c) => c.id !== target.id);
    const distractors: string[] = [];
    for (let step = 0; step < distractorPool.length && distractors.length < 3; step++) {
      const candidate = distractorPool[(i * 3 + step) % distractorPool.length];
      const text = shortenOption(candidate.text);
      if (text !== correctOption && !distractors.includes(text)) {
        distractors.push(text);
      }
    }

    while (distractors.length < 3) {
      distractors.push(
        `Nenhuma das alternativas corresponde ao conteúdo da Pág. ${target.page} (distrator ${distractors.length + 1}).`
      );
    }

    // Deterministic rotation of correct option index (0..3)
    const correctIndex = i % 4;
    const options = [...distractors];
    options.splice(correctIndex, 0, correctOption);

    const questionText = parsed
      ? `Sobre "${parsed.subject}" (em "${target.title}", Pág. ${target.page}), qual afirmação está correta?`
      : `Qual afirmação corresponde exatamente ao conteúdo de "${target.title}" na Pág. ${target.page}, Parágrafo ${target.paragraph}?`;

    questions.push({
      id: `qz-${target.docId}-${target.page}-${target.paragraph}-${i + 1}`,
      question: questionText,
      options,
      correctIndex,
      explanation: `Baseado diretamente em ${citation.formatted}: ${firstSentence}`,
      citation,
    });
  }

  return questions;
}

/**
 * Generates grounded Flashcards and Multiple-Choice Quiz questions directly
 * from ingested document chunks, preserving exact page & paragraph citations.
 */
export function generateStudyDeck(
  allChunks: DocumentChunk[],
  options: GenerateStudyOptions = {}
): StudyDeck {
  const { docId, count = 6 } = options;
  const filtered = docId ? allChunks.filter((c) => c.docId === docId) : allChunks;

  if (filtered.length === 0) {
    return {
      docId: docId ?? null,
      generatedAt: new Date().toISOString(),
      flashcards: [],
      quiz: [],
    };
  }

  const safeCount = Math.max(1, Math.min(count, filtered.length, 20));

  // Spread selections evenly across pages for broader study coverage
  const selected: DocumentChunk[] = [];
  const stride = filtered.length / safeCount;
  const usedIds = new Set<string>();

  for (let i = 0; i < safeCount; i++) {
    const idx = Math.min(filtered.length - 1, Math.floor(i * stride));
    const chunk = filtered[idx];
    if (!usedIds.has(chunk.id)) {
      selected.push(chunk);
      usedIds.add(chunk.id);
    }
  }

  for (const chunk of filtered) {
    if (selected.length >= safeCount) break;
    if (!usedIds.has(chunk.id)) {
      selected.push(chunk);
      usedIds.add(chunk.id);
    }
  }

  const flashcards = selected.map((chunk, idx) => buildFlashcardFromChunk(chunk, idx));
  const quiz = buildQuizFromChunks(selected.slice(0, Math.min(selected.length, 5)), allChunks);

  return {
    docId: docId ?? null,
    generatedAt: new Date().toISOString(),
    flashcards,
    quiz,
  };
}
