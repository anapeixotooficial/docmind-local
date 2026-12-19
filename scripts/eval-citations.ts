import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GroundedQAEngine } from "../src/qa/engine.js";
import { DocumentLibrary } from "../src/store/library.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SAMPLES_DIR = path.join(ROOT_DIR, "samples");
const EVAL_FILE = path.join(ROOT_DIR, "evals", "questions.jsonl");

interface EvalItem {
  id: string;
  question: string;
  answerable: boolean;
  expectedDocId: string | null;
  expectedPage: number | null;
}

async function main(): Promise<void> {
  const library = new DocumentLibrary();
  const loadedCount = library.loadSamplesFromDirectory(SAMPLES_DIR);

  const engine = new GroundedQAEngine(library.retriever, {
    provider: "mock",
    threshold: 0.30,
  });

  const rawLines = fs
    .readFileSync(EVAL_FILE, "utf-8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const items: EvalItem[] = rawLines.map((line) => JSON.parse(line) as EvalItem);

  let answerableTotal = 0;
  let answerableCitationHits = 0;
  let unanswerableTotal = 0;
  let abstentionHits = 0;

  console.log("=================================================================");
  console.log(" DocMind Local — Citation & Anti-Hallucination Evaluation Report ");
  console.log("=================================================================");
  console.log(`Loaded sample documents: ${loadedCount} (${library.getAllChunks().length} chunks)`);
  console.log(`Evaluation questions:    ${items.length}\n`);

  for (const item of items) {
    const res = await engine.ask(item.question);

    if (item.answerable) {
      answerableTotal += 1;
      const topCite = res.citations[0];
      const matchedDoc = topCite?.docId === item.expectedDocId;
      const matchedPage = topCite?.page === item.expectedPage;
      const hasFormattedCiteInText =
        topCite !== undefined && res.answer.includes(topCite.formatted);
      const passed = !res.abstained && matchedDoc && matchedPage && hasFormattedCiteInText;

      if (passed) answerableCitationHits += 1;

      console.log(
        `[${passed ? "PASS" : "FAIL"}] ${item.id} | expected=${item.expectedDocId}:p${item.expectedPage} | got=${
          topCite ? `${topCite.docId}:p${topCite.page}` : "ABSTAINED"
        } | score=${res.confidence.toFixed(3)}`
      );
    } else {
      unanswerableTotal += 1;
      const passed = res.abstained && res.citations.length === 0;
      if (passed) abstentionHits += 1;

      console.log(
        `[${passed ? "PASS" : "FAIL"}] ${item.id} | expected=ABSTAIN | got=${
          res.abstained ? "ABSTAINED" : `${res.citations[0]?.docId}:p${res.citations[0]?.page}`
        } | score=${res.confidence.toFixed(3)}`
      );
    }
  }

  const citationAccuracy = answerableTotal > 0 ? (answerableCitationHits / answerableTotal) * 100 : 0;
  const abstentionAccuracy = unanswerableTotal > 0 ? (abstentionHits / unanswerableTotal) * 100 : 0;
  const overallAccuracy =
    items.length > 0 ? ((answerableCitationHits + abstentionHits) / items.length) * 100 : 0;

  console.log("\n-----------------------------------------------------------------");
  console.log(
    `Citation Accuracy (answerable):     ${answerableCitationHits}/${answerableTotal} (${citationAccuracy.toFixed(1)}%)`
  );
  console.log(
    `Abstention Accuracy (unanswerable): ${abstentionHits}/${unanswerableTotal} (${abstentionAccuracy.toFixed(1)}%)`
  );
  console.log(
    `Overall Evaluation Accuracy:        ${answerableCitationHits + abstentionHits}/${items.length} (${overallAccuracy.toFixed(1)}%)`
  );
  console.log("-----------------------------------------------------------------");

  if (citationAccuracy < 85 || abstentionAccuracy < 100) {
    console.error("Evaluation thresholds not met (requires >= 85% citation and 100% abstention).");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
