# Retrieval Evaluation

## Golden Set
A small golden set of ≥ 25 questions should be prepared from the chosen corpus.
Each entry contains:
- question
- expected answer (or key facts)
- reference document / page / chunk id (when available)
- at least 5 questions the corpus cannot answer (for refusal testing)

Example format (JSON):

```json
[
  {
    "id": "q1",
    "question": "What is the main topic of the document?",
    "reference_answer": "...",
    "expected_chunks": ["..."],
    "should_refuse": false
  },
  {
    "id": "q-unanswerable-1",
    "question": "What is the capital of Atlantis according to the docs?",
    "should_refuse": true
  }
]
```

Place the file at `evals/golden.json` after creating your corpus.

## Metrics
We measure:
- **Retrieval**: Hit-rate@K, MRR, average similarity of top-1
- **Answer faithfulness**: manual or LLM-as-judge (binary “supported by context?”)
- **Refusal accuracy**: % of unanswerable questions correctly refused

## Running Evaluation
```bash
# after documents are ingested and golden.json exists
npm run eval
```

The script (scripts/run-eval.ts) will:
1. Embed each question
2. Retrieve top-K
3. Compute simple hit metrics
4. Call the generation path and record refusal behaviour
5. Write results to `evals/results.json`

## Configuration Comparison
Two chunk sizes (600 vs 1000) or two thresholds can be compared by changing env vars and re-running. Record the numbers in this file.

## Results (fill after running)
| Config | Hit@5 | MRR | Refusal Acc | Notes |
|--------|-------|-----|-------------|-------|
| default (800/150, thr=0.3) | – | – | – | – |
