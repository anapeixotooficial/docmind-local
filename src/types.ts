export interface DocumentChunk {
  id: string;
  docId: string;
  title: string;
  page: number;
  paragraph: number;
  text: string;
  embedding: number[];
}

export interface IngestedDocument {
  docId: string;
  title: string;
  pages: number;
  chunkCount: number;
  createdAt: string;
  chunks: DocumentChunk[];
}

export interface Citation {
  docId: string;
  title: string;
  page: number;
  paragraph: number;
  formatted: string;
  excerpt: string;
  score: number;
}

export interface RetrievalHit {
  chunk: DocumentChunk;
  cosineScore: number;
  bm25Score: number;
  hybridScore: number;
  matchedTerms: number;
  citation: Citation;
}

export interface QAResponse {
  question: string;
  answer: string;
  abstained: boolean;
  confidence: number;
  provider: "mock" | "real";
  citations: Citation[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  citation: Citation;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  citation: Citation;
}

export interface StudyDeck {
  docId: string | null;
  generatedAt: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}
