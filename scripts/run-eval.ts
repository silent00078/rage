/**
 * Minimal evaluation harness.
 * Requires: documents already ingested + evals/golden.json
 */
import { retrieve } from "../src/lib/retrieval";
import { generateAnswer } from "../src/lib/generation";
import fs from "fs";
import path from "path";

async function main() {
  const goldenPath = path.join(process.cwd(), "evals", "golden.json");
  if (!fs.existsSync(goldenPath)) {
    console.log("No evals/golden.json found. Create one from your corpus first.");
    process.exit(0);
  }

  const golden = JSON.parse(fs.readFileSync(goldenPath, "utf-8"));
  const results: any[] = [];

  for (const item of golden) {
    const chunks = await retrieve(item.question);
    const { answer, refused } = await generateAnswer(item.question, chunks);
    results.push({
      id: item.id,
      question: item.question,
      num_retrieved: chunks.length,
      top_similarity: chunks[0]?.similarity ?? 0,
      refused,
      should_refuse: !!item.should_refuse,
      answer_preview: answer.slice(0, 200),
    });
  }

  const outDir = path.join(process.cwd(), "evals");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2));
  console.log(`Wrote ${results.length} results to evals/results.json`);
}

main().catch(console.error);
