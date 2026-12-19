import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";
import { GroundedQAEngine } from "./qa/engine.js";
import { DocumentLibrary } from "./store/library.js";
import { generateStudyDeck } from "./study/flashcards.js";
import { renderStudyUI } from "./ui/page.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SAMPLES_DIR = path.resolve(__dirname, "..", "samples");

const AddDocumentSchema = z.object({
  docId: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/, "docId must contain only letters, numbers, dashes, or underscores"),
  title: z.string().min(2).max(160).optional(),
  content: z.string().min(20, "Document content must be at least 20 characters"),
});

const AskSchema = z.object({
  question: z.string().min(2, "Question must be at least 2 characters").max(500),
  docId: z.string().optional(),
  topK: z.number().int().min(1).max(10).optional(),
  threshold: z.number().min(0).max(1).optional(),
});

const FlashcardsSchema = z.object({
  docId: z.string().optional(),
  count: z.number().int().min(1).max(20).optional(),
});

export interface ServerOptions {
  samplesDir?: string;
  loadSamples?: boolean;
  threshold?: number;
  provider?: "mock" | "real";
  logger?: boolean;
}

export function buildServer(options: ServerOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const library = new DocumentLibrary();

  if (options.loadSamples !== false) {
    library.loadSamplesFromDirectory(options.samplesDir ?? DEFAULT_SAMPLES_DIR);
  }

  const qaEngine = new GroundedQAEngine(library.retriever, {
    threshold: options.threshold,
    provider: options.provider,
  });

  app.get("/", async (_request, reply) => {
    return reply.type("text/html; charset=utf-8").send(renderStudyUI());
  });

  app.get("/health", async () => {
    const docs = library.listSummaries();
    return {
      status: "ok",
      service: "docmind-local",
      version: "0.1.0",
      offline: (options.provider ?? process.env.LLM_PROVIDER ?? "mock") !== "real",
      documents: docs.length,
      chunks: library.getAllChunks().length,
    };
  });

  app.get("/api/v1/documents", async () => {
    return { documents: library.listSummaries() };
  });

  app.post("/api/v1/documents", async (request, reply) => {
    const parsed = AddDocumentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid document payload",
        details: parsed.error.flatten(),
      });
    }
    const { docId, title, content } = parsed.data;
    const doc = library.addDocument(docId, content, title);
    return reply.status(201).send({
      document: {
        docId: doc.docId,
        title: doc.title,
        pages: doc.pages,
        chunkCount: doc.chunkCount,
        createdAt: doc.createdAt,
      },
    });
  });

  app.delete<{ Params: { docId: string } }>("/api/v1/documents/:docId", async (request, reply) => {
    const removed = library.removeDocument(request.params.docId);
    if (!removed) {
      return reply.status(404).send({ error: "Document not found" });
    }
    return { deleted: true, docId: request.params.docId };
  });

  app.post("/api/v1/ask", async (request, reply) => {
    const parsed = AskSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid question payload",
        details: parsed.error.flatten(),
      });
    }
    const { question, docId, topK, threshold } = parsed.data;
    const result = await qaEngine.ask(question, { docId, topK, threshold });
    return result;
  });

  app.post("/api/v1/flashcards", async (request, reply) => {
    const parsed = FlashcardsSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid flashcards payload",
        details: parsed.error.flatten(),
      });
    }
    const deck = generateStudyDeck(library.getAllChunks(), {
      docId: parsed.data.docId,
      count: parsed.data.count ?? 6,
    });
    return deck;
  });

  return app;
}
