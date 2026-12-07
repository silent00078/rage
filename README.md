# Production RAG Service

Production-grade Retrieval-Augmented Generation service. Upload your own documents (PDF, DOCX, TXT, MD), ask questions in plain language, and receive grounded answers with citations and similarity scores.

**Stack:** Next.js 15 (App Router) · Supabase (Postgres + pgvector) · OpenAI embeddings + chat · Deployed on Vercel

This project follows the layered architecture required by the portfolio brief while being optimized for Vercel + Supabase.

## Features (Mandatory)

- Document upload & ingestion (PDF / DOCX / TXT / MD)
- Content hashing + deduplication
- Chunking with overlap + metadata
- Vector embeddings (text-embedding-3-small) stored in pgvector
- Semantic retrieval via HNSW + cosine similarity
- Grounded generation with mandatory citations / refusal
- Input guardrails (empty, length, basic prompt-injection)
- Clean REST-style API routes
- Modern React frontend (extra marks)
- Health endpoint, proper HTTP status codes
- Evaluation harness + golden questions

## Quick Start

### 1. Supabase setup

1. Create a free project at https://supabase.com
2. Go to SQL Editor → run the contents of `supabase-schema.sql`
3. Copy Project URL + anon key + service_role key

### 2. Local development

```bash
cp .env.example .env.local
# fill in the values

npm install
npm run dev
```

Open http://localhost:3000

### 3. Deploy to Vercel

1. Push this repo to GitHub (public)
2. Import project in Vercel
3. Add the same environment variables (use Vercel ↔ Supabase integration if available)
4. Deploy → public URL ready

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Liveness |
| GET | `/api/documents` | List documents |
| POST | `/api/documents` | Upload (multipart `file`) |
| DELETE | `/api/documents?id=` | Delete document + chunks |
| POST | `/api/query` | `{ "query": "..." }` → answer + citations |

Swagger-like exploration is available via the frontend; full OpenAPI can be generated if needed.

## Project Structure (Layered)

```
src/
  lib/
    config.ts        # Settings & env
    supabase.ts      # DB clients
    openai.ts        # Embeddings + LLM
    chunking.ts      # Text splitting
    ingestion.ts     # Extract → chunk → embed → store
    retrieval.ts     # Vector search
    generation.ts    # Prompt + grounded answer
    guardrails.ts    # Input / output checks
  app/
    api/             # Route handlers (API layer)
    page.tsx         # Frontend
```

## Design Decisions

See **DESIGN.md** for full justification of chunking strategy, embedding model, vector store, LLM, retrieval settings, and prompt design.

## Evaluation

See **EVAL.md** and run:

```bash
npm run eval
```

(Requires the same env vars and at least a few ingested documents + a golden set.)

## Testing

- Manual: use the UI and the API routes
- Automated: extend with Jest / Playwright as needed
- Guardrails are demonstrated by sending injection-style queries

## License

MIT – built for the AgentIC AI Portfolio Project.
