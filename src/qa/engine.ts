import { tokenize } from "../ingest/chunker.js";
import type { HybridRetriever } from "../rag/retriever.js";
import type { QAResponse, RetrievalHit } from "../types.js";

export const ABSTENTION_MESSAGE =
  "Não encontrei base nos documentos carregados para responder a essa pergunta com segurança. Carregue um material relacionado ou reformule a consulta.";

export interface QAEngineOptions {
  threshold?: number;
  provider?: "mock" | "real";
  apiUrl?: string;
  apiKey?: string;
  model?: string;
  topK?: number;
}

export interface AskOptions {
  docId?: string;
  topK?: number;
  threshold?: number;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
}

function selectBestSentences(query: string, chunkText: string, maxSentences = 2): string {
  const sentences = splitSentences(chunkText);
  if (sentences.length <= maxSentences) {
    return chunkText;
  }
  const qTokens = new Set(tokenize(query));
  const scored = sentences.map((sentence, idx) => {
    const sTokens = tokenize(sentence);
    let overlap = 0;
    for (const tok of sTokens) {
      if (qTokens.has(tok)) overlap += 1;
    }
    return { sentence, idx, overlap };
  });

  scored.sort((a, b) => b.overlap - a.overlap || a.idx - b.idx);
  const chosen = scored.slice(0, maxSentences).sort((a, b) => a.idx - b.idx);
  return chosen.map((c) => c.sentence).join(" ");
}

function buildMockGroundedAnswer(question: string, hits: RetrievalHit[]): string {
  const primary = hits[0];
  const primaryText = selectBestSentences(question, primary.chunk.text, 2);
  const parts: string[] = [
    `Com base nos documentos carregados:\n\n• ${primaryText} ${primary.citation.formatted}`,
  ];

  // Include a secondary supporting passage if it is also strongly relevant
  if (hits.length > 1 && hits[1].hybridScore >= primary.hybridScore * 0.72) {
    const secondary = hits[1];
    const secondaryText = selectBestSentences(question, secondary.chunk.text, 1);
    parts.push(`• Complemento: ${secondaryText} ${secondary.citation.formatted}`);
  }

  return parts.join("\n\n");
}

export class GroundedQAEngine {
  private readonly threshold: number;
  private readonly provider: "mock" | "real";
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly defaultTopK: number;

  constructor(
    private readonly retriever: HybridRetriever,
    options: QAEngineOptions = {}
  ) {
    this.threshold = options.threshold ?? Number(process.env.RETRIEVAL_THRESHOLD ?? 0.30);
    const envProvider = process.env.LLM_PROVIDER === "real" ? "real" : "mock";
    this.provider = options.provider ?? envProvider;
    this.apiUrl = options.apiUrl ?? process.env.LLM_API_URL ?? "http://127.0.0.1:11434/v1/chat/completions";
    this.apiKey = options.apiKey ?? process.env.LLM_API_KEY ?? "";
    this.model = options.model ?? process.env.LLM_MODEL ?? "qwen2.5:7b-instruct";
    this.defaultTopK = options.topK ?? 3;
  }

  public async ask(question: string, options: AskOptions = {}): Promise<QAResponse> {
    const trimmed = question.trim();
    const effectiveThreshold = options.threshold ?? this.threshold;
    const topK = options.topK ?? this.defaultTopK;

    if (!trimmed) {
      return {
        question,
        answer: ABSTENTION_MESSAGE,
        abstained: true,
        confidence: 0,
        provider: this.provider,
        citations: [],
      };
    }

    const hits = this.retriever.retrieve(trimmed, { topK, docId: options.docId });
    const topHit = hits[0];

    // Anti-hallucination gate: refuse to answer if top score is below threshold
    if (!topHit || topHit.hybridScore < effectiveThreshold) {
      return {
        question: trimmed,
        answer: ABSTENTION_MESSAGE,
        abstained: true,
        confidence: topHit ? topHit.hybridScore : 0,
        provider: this.provider,
        citations: [],
      };
    }

    const groundedHits = hits.filter(
      (h, idx) => idx === 0 || h.hybridScore >= Math.max(effectiveThreshold, topHit.hybridScore * 0.65)
    );

    const citations = groundedHits.map((h) => h.citation);

    if (this.provider === "real") {
      try {
        const answer = await this.callRealProvider(trimmed, groundedHits);
        return {
          question: trimmed,
          answer,
          abstained: false,
          confidence: topHit.hybridScore,
          provider: "real",
          citations,
        };
      } catch {
        // Safe offline fallback if local/remote LLM endpoint is unavailable
        const fallbackAnswer = buildMockGroundedAnswer(trimmed, groundedHits);
        return {
          question: trimmed,
          answer: fallbackAnswer,
          abstained: false,
          confidence: topHit.hybridScore,
          provider: "mock",
          citations,
        };
      }
    }

    const answer = buildMockGroundedAnswer(trimmed, groundedHits);
    return {
      question: trimmed,
      answer,
      abstained: false,
      confidence: topHit.hybridScore,
      provider: "mock",
      citations,
    };
  }

  private async callRealProvider(question: string, hits: RetrievalHit[]): Promise<string> {
    const contextBlock = hits
      .map((h) => `${h.citation.formatted}\n${h.chunk.text}`)
      .join("\n\n---\n\n");

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: this.model,
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content:
              "Você é o DocMind Local, um assistente de estudo estritamente fundamentado. Responda em português usando EXCLUSIVAMENTE os trechos fornecidos e SEMPRE inclua a citação exata no formato [Documento, Pág. X, Parágrafo Y]. Se os trechos não responderem à pergunta, diga exatamente: Não encontrei base nos documentos carregados.",
          },
          {
            role: "user",
            content: `Contexto:\n${contextBlock}\n\nPergunta: ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM provider returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response from LLM provider");
    }
    return content;
  }
}
