# Design Decisions

## Corpus
- User-provided documents (course notes, policies, manuals, research papers).
- Supported formats: PDF, DOCX, plain text / Markdown (minimum required + TXT/MD bonus).
- Why these: most common knowledge sources; extraction libraries are mature and free of heavy native deps on Vercel.

## Text Extraction
- `pdf-parse` for PDF, `mammoth` for DOCX.
- Justification: pure JS, works in serverless, good text quality for the majority of documents.
- Tables / scanned PDFs are a known limitation (future: OCR / layout-aware parsers).

## Chunking Strategy
- Recursive character splitter, target size 800 tokens/chars, 150 overlap.
- Breaks prefer paragraph then sentence boundaries.
- Why: preserves local context, simple, fast, reproducible. Semantic chunkers or parent-document retrieval add latency and complexity without guaranteed gain on small-to-medium corpora.
- Alternatives considered: fixed-size only (worse coherence), sentence-window (higher cost).

## Embedding Model
- OpenAI `text-embedding-3-small` (1536 dims).
- Why: excellent quality/price, strong multilingual capability, native support in the ecosystem, easy dimension match for pgvector.
- Local models (e.g. all-MiniLM) rejected for quality and operational simplicity on Vercel.

## Vector Database
- Supabase Postgres + pgvector with HNSW index (cosine).
- Why: fully managed, integrates with Vercel, ACID, easy auth/storage later, free tier sufficient for portfolio scale.
- Alternatives (Pinecone, Weaviate, Chroma) require extra accounts/services; pgvector keeps the stack minimal.

## Retrieval Settings
- Top-K = 5, cosine similarity threshold ≈ 0.3 (tunable via env).
- Pure dense retrieval first; hybrid (BM25 + dense) left as future improvement.
- Reranking omitted for latency/cost on the free tier; can be added with Cohere or a cross-encoder.

## LLM
- `gpt-4o-mini` (temperature 0.1).
- Why: strong instruction following, low cost/latency, excellent at staying grounded when given clear system prompt.
- System prompt forces refusal when context is insufficient and requires explicit [chunk N] citations.

## Prompt Design
- Strict system message + context blocks labeled `[chunk N]`.
- Explicit refusal phrase so the frontend can highlight it.
- No tool-calling or multi-hop needed for the core requirement.

## Guardrails
- Input: empty / too-long queries, simple regex for common injection phrases.
- Output: model is instructed never to invent citations; refusal path when best similarity is low.
- File-type validation and content hashing prevent obvious abuse.

## Architecture Choice (Next.js vs pure FastAPI)
- Next.js App Router + Route Handlers provide the same clean API surface while enabling one-command Vercel deployment and a polished React frontend (extra marks).
- Business logic is still cleanly layered in `src/lib/*` exactly as requested (config, ingestion, retrieval, generation, guardrails).
- If a pure FastAPI backend is preferred later, the lib modules can be ported almost 1:1; the current choice maximises deployability and UX.

## Error Handling
- Consistent HTTP status codes (400, 404-equivalent via messages, 415, 422, 500).
- Deduplication returns 200 with a clear flag.
- Service-role key used only server-side.
