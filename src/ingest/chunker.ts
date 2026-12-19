import type { DocumentChunk, IngestedDocument } from "../types.js";

export const EMBEDDING_DIM = 64;

const STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "do", "da", "dos", "das",
  "em", "no", "na", "nos", "nas", "por", "para", "com", "sem", "sob", "sobre",
  "entre", "ate", "apos", "como", "que", "qual", "quais", "quem", "onde", "quando",
  "porque", "porquê", "se", "ou", "e", "mas", "tambem", "mais", "menos", "muito",
  "muita", "muitos", "muitas", "pouco", "todo", "toda", "todos", "todas", "este",
  "esta", "estes", "estas", "esse", "essa", "esses", "essas", "aquele", "aquela",
  "isso", "isto", "aquilo", "ser", "estar", "ter", "haver", "foi", "sao", "era",
  "pode", "podem", "deve", "devem", "sua", "seu", "suas", "seus", "pelo", "pela",
  "pelos", "pelas", "ao", "aos", "a", "num", "numa", "nao", "sim", "ja", "so",
  "the", "is", "are", "was", "were", "in", "on", "at", "to", "for", "of", "and",
  "or", "with", "by", "from", "an", "be", "this", "that", "what", "which", "how",
  "quantos", "quantas", "segundo", "ano", "anos", "faz", "funciona", "funcionam",
  "existem", "existe", "forma", "cada", "outro", "outra", "outros", "outras",
  "realizada", "realizado", "compoem", "compoe", "usado", "usada", "usados", "usadas",
]);

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic 64-dimensional L2-normalized embedding using token unigrams,
 * bigrams, and character 4-grams (offline, zero external dependencies).
 */
export function computeEmbedding(text: string, dim = EMBEDDING_DIM): number[] {
  const vec = new Array<number>(dim).fill(0);
  const tokens = tokenize(text);

  if (tokens.length === 0) {
    return vec;
  }

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    // Unigram feature (strongest weight)
    const h1 = fnv1aHash(`u:${token}`);
    const sign1 = (h1 & 1) === 0 ? 1 : -1;
    vec[h1 % dim] += sign1 * 2.0;

    // Character 4-grams for morphological tolerance (Portuguese inflections)
    if (token.length >= 4) {
      const limit = Math.min(token.length - 3, 8);
      for (let j = 0; j < limit; j++) {
        const gram = token.slice(j, j + 4);
        const hg = fnv1aHash(`g:${gram}`);
        const signG = (hg & 1) === 0 ? 1 : -1;
        vec[hg % dim] += signG * 0.6;
      }
    }

    // Token bigram for phrase context
    if (i + 1 < tokens.length) {
      const bigram = `${token}_${tokens[i + 1]}`;
      const h2 = fnv1aHash(`b:${bigram}`);
      const sign2 = (h2 & 1) === 0 ? 1 : -1;
      vec[h2 % dim] += sign2 * 1.2;
    }
  }

  let norm = 0;
  for (let i = 0; i < dim; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm);

  if (norm === 0) {
    return vec;
  }

  for (let i = 0; i < dim; i++) {
    vec[i] = Number((vec[i] / norm).toFixed(6));
  }

  return vec;
}

export interface ChunkDocumentInput {
  docId: string;
  title?: string;
  content: string;
  maxPlainCharsPerPage?: number;
}

const PAGE_MARKER_REGEX = /<!--\s*page\s*:\s*(\d+)\s*-->/gi;

function extractTitle(content: string, fallback: string): string {
  const headingMatch = content.match(/^#\s+(.+)$/m);
  if (headingMatch && headingMatch[1]) {
    return headingMatch[1].trim();
  }
  return fallback;
}

function splitParagraphs(pageContent: string): string[] {
  const rawBlocks = pageContent
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  const paragraphs: string[] = [];
  let pendingHeading = "";

  for (const block of rawBlocks) {
    // Strip markdown heading markers if standalone heading, attach to next paragraph
    if (/^#{1,6}\s+/.test(block) && !block.includes("\n")) {
      pendingHeading = block.replace(/^#{1,6}\s+/, "").trim();
      continue;
    }

    const cleaned = block
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) continue;

    if (pendingHeading) {
      paragraphs.push(`${pendingHeading}: ${cleaned}`);
      pendingHeading = "";
    } else {
      paragraphs.push(cleaned);
    }
  }

  if (pendingHeading && paragraphs.length === 0) {
    paragraphs.push(pendingHeading);
  }

  return paragraphs;
}

/**
 * Parses Markdown (with `<!-- page: N -->` markers) or plain text into
 * page- and paragraph-indexed chunks with deterministic 64-dim embeddings.
 */
export function chunkDocument(input: ChunkDocumentInput): IngestedDocument {
  const { docId, content, maxPlainCharsPerPage = 1600 } = input;
  const title = input.title?.trim() || extractTitle(content, docId);
  const normalizedContent = content.replace(/\r\n/g, "\n").trim();

  const matches = Array.from(normalizedContent.matchAll(PAGE_MARKER_REGEX));
  const pagesData: Array<{ page: number; body: string }> = [];

  if (matches.length > 0) {
    for (let i = 0; i < matches.length; i++) {
      const match = matches[i];
      const pageNum = Number.parseInt(match[1], 10);
      const start = (match.index ?? 0) + match[0].length;
      const end = i + 1 < matches.length ? (matches[i + 1].index ?? normalizedContent.length) : normalizedContent.length;
      const body = normalizedContent.slice(start, end).trim();
      if (body.length > 0) {
        pagesData.push({ page: Number.isNaN(pageNum) ? i + 1 : pageNum, body });
      }
    }
  } else {
    // Plain text fallback: paginate by paragraph boundaries up to maxPlainCharsPerPage
    const allParas = splitParagraphs(normalizedContent);
    let currentPage = 1;
    let buffer: string[] = [];
    let currentLen = 0;

    for (const para of allParas) {
      if (buffer.length > 0 && currentLen + para.length > maxPlainCharsPerPage) {
        pagesData.push({ page: currentPage, body: buffer.join("\n\n") });
        currentPage += 1;
        buffer = [];
        currentLen = 0;
      }
      buffer.push(para);
      currentLen += para.length;
    }

    if (buffer.length > 0) {
      pagesData.push({ page: currentPage, body: buffer.join("\n\n") });
    }
  }

  const chunks: DocumentChunk[] = [];
  for (const pageEntry of pagesData) {
    const paragraphs = splitParagraphs(pageEntry.body);
    paragraphs.forEach((paraText, idx) => {
      const paragraphNum = idx + 1;
      chunks.push({
        id: `${docId}::p${pageEntry.page}::par${paragraphNum}`,
        docId,
        title,
        page: pageEntry.page,
        paragraph: paragraphNum,
        text: paraText,
        embedding: computeEmbedding(paraText),
      });
    });
  }

  const maxPage = pagesData.reduce((acc, p) => Math.max(acc, p.page), 0);

  return {
    docId,
    title,
    pages: maxPage,
    chunkCount: chunks.length,
    createdAt: new Date().toISOString(),
    chunks,
  };
}
