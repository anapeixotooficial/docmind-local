import { computeEmbedding, tokenize } from "../ingest/chunker.js";
import type { Citation, DocumentChunk, RetrievalHit } from "../types.js";

export function formatCitation(chunk: Pick<DocumentChunk, "title" | "page" | "paragraph">): string {
  return `[${chunk.title}, Pág. ${chunk.page}, Parágrafo ${chunk.paragraph}]`;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

export interface RetrieveOptions {
  topK?: number;
  docId?: string;
}

interface IndexedChunk {
  chunk: DocumentChunk;
  tokens: string[];
  termFreq: Map<string, number>;
  prefixSet: Set<string>;
}

/**
 * 100% offline hybrid retriever combining deterministic 64-dim cosine similarity
 * and BM25 lexical scoring with exact page & paragraph citations.
 */
export class HybridRetriever {
  private indexed: IndexedChunk[] = [];
  private docFreq: Map<string, number> = new Map();
  private avgDocLen = 1;

  constructor(chunks: DocumentChunk[] = []) {
    if (chunks.length > 0) {
      this.setChunks(chunks);
    }
  }

  public setChunks(chunks: DocumentChunk[]): void {
    this.docFreq.clear();
    let totalLen = 0;

    this.indexed = chunks.map((chunk) => {
      const tokens = tokenize(`${chunk.title} ${chunk.text}`);
      totalLen += tokens.length;
      const termFreq = new Map<string, number>();
      const prefixSet = new Set<string>();

      for (const tok of tokens) {
        termFreq.set(tok, (termFreq.get(tok) ?? 0) + 1);
        if (tok.length >= 5) {
          prefixSet.add(tok.slice(0, 5));
        }
      }

      for (const uniqueTerm of termFreq.keys()) {
        this.docFreq.set(uniqueTerm, (this.docFreq.get(uniqueTerm) ?? 0) + 1);
      }

      return { chunk, tokens, termFreq, prefixSet };
    });

    this.avgDocLen = this.indexed.length > 0 ? Math.max(totalLen / this.indexed.length, 1) : 1;
  }

  public retrieve(query: string, options: RetrieveOptions = {}): RetrievalHit[] {
    const { topK = 5, docId } = options;
    const candidates = docId
      ? this.indexed.filter((entry) => entry.chunk.docId === docId)
      : this.indexed;

    if (candidates.length === 0) {
      return [];
    }

    const queryTokens = Array.from(new Set(tokenize(query)));
    if (queryTokens.length === 0) {
      return [];
    }

    const queryEmbedding = computeEmbedding(query);
    const totalDocs = Math.max(this.indexed.length, 1);
    const k1 = 1.5;
    const b = 0.75;

    const hits: RetrievalHit[] = candidates.map((entry) => {
      const rawCosine = cosineSimilarity(queryEmbedding, entry.chunk.embedding);
      const cosineScore = Math.max(0, rawCosine);

      let bm25Raw = 0;
      let matchedTerms = 0;
      const docLen = Math.max(entry.tokens.length, 1);

      for (const qTok of queryTokens) {
        const tf = entry.termFreq.get(qTok) ?? 0;
        if (tf > 0) {
          matchedTerms += 1;
          const df = this.docFreq.get(qTok) ?? 1;
          const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
          bm25Raw += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLen / this.avgDocLen))));
        } else if (qTok.length >= 5 && entry.prefixSet.has(qTok.slice(0, 5))) {
          // Soft stem/prefix credit for Portuguese inflections
          matchedTerms += 0.6;
          bm25Raw += 0.45;
        }
      }

      // Smooth absolute normalization so out-of-scope queries stay near 0
      const bm25Norm = bm25Raw > 0 ? bm25Raw / (bm25Raw + 2.5) : 0;
      const coverageRatio = Math.min(1, matchedTerms / Math.max(queryTokens.length, 1));

      let hybridScore = 0.30 * cosineScore + 0.45 * bm25Norm + 0.25 * coverageRatio;

      // Guard against pure hash collisions or single accidental word overlap on long queries
      if (matchedTerms < 0.6) {
        hybridScore = Math.min(hybridScore, 0.12);
      } else if (queryTokens.length >= 3 && matchedTerms < 1.6) {
        hybridScore *= 0.4;
      }

      hybridScore = Number(Math.min(1, Math.max(0, hybridScore)).toFixed(4));

      const excerpt =
        entry.chunk.text.length > 240
          ? `${entry.chunk.text.slice(0, 237).trim()}...`
          : entry.chunk.text;

      const citation: Citation = {
        docId: entry.chunk.docId,
        title: entry.chunk.title,
        page: entry.chunk.page,
        paragraph: entry.chunk.paragraph,
        formatted: formatCitation(entry.chunk),
        excerpt,
        score: hybridScore,
      };

      return {
        chunk: entry.chunk,
        cosineScore: Number(cosineScore.toFixed(4)),
        bm25Score: Number(bm25Norm.toFixed(4)),
        hybridScore,
        matchedTerms: Number(matchedTerms.toFixed(2)),
        citation,
      };
    });

    hits.sort((a, b) => {
      if (b.hybridScore !== a.hybridScore) return b.hybridScore - a.hybridScore;
      return b.bm25Score - a.bm25Score;
    });

    return hits.slice(0, topK);
  }
}
