import fs from "node:fs";
import path from "node:path";
import { chunkDocument } from "../ingest/chunker.js";
import { HybridRetriever } from "../rag/retriever.js";
import type { DocumentChunk, IngestedDocument } from "../types.js";

export interface DocumentSummary {
  docId: string;
  title: string;
  pages: number;
  chunkCount: number;
  createdAt: string;
}

export class DocumentLibrary {
  private readonly docs = new Map<string, IngestedDocument>();
  public readonly retriever: HybridRetriever;

  constructor() {
    this.retriever = new HybridRetriever();
  }

  public addDocument(docId: string, content: string, title?: string): IngestedDocument {
    const ingested = chunkDocument({ docId, title, content });
    this.docs.set(ingested.docId, ingested);
    this.reindex();
    return ingested;
  }

  public removeDocument(docId: string): boolean {
    const removed = this.docs.delete(docId);
    if (removed) {
      this.reindex();
    }
    return removed;
  }

  public getDocument(docId: string): IngestedDocument | undefined {
    return this.docs.get(docId);
  }

  public listSummaries(): DocumentSummary[] {
    return Array.from(this.docs.values()).map((d) => ({
      docId: d.docId,
      title: d.title,
      pages: d.pages,
      chunkCount: d.chunkCount,
      createdAt: d.createdAt,
    }));
  }

  public getAllChunks(): DocumentChunk[] {
    const all: DocumentChunk[] = [];
    for (const doc of this.docs.values()) {
      all.push(...doc.chunks);
    }
    return all;
  }

  public loadSamplesFromDirectory(samplesDir: string): number {
    if (!fs.existsSync(samplesDir)) {
      return 0;
    }
    const files = fs
      .readdirSync(samplesDir)
      .filter((f) => f.endsWith(".md") || f.endsWith(".txt"))
      .sort();

    let loaded = 0;
    for (const file of files) {
      const fullPath = path.join(samplesDir, file);
      const content = fs.readFileSync(fullPath, "utf-8");
      const docId = path.basename(file, path.extname(file));
      this.addDocument(docId, content);
      loaded += 1;
    }
    return loaded;
  }

  private reindex(): void {
    this.retriever.setChunks(this.getAllChunks());
  }
}
