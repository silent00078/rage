-- Enable pgvector
create extension if not exists vector;

-- Documents table
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  file_hash text not null unique,
  content_type text,
  size_bytes bigint,
  num_chunks integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Chunks with embeddings (text-embedding-3-small = 1536 dims)
create table if not exists chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding vector(1536),
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

create index if not exists chunks_document_id_idx on chunks(document_id);
create index if not exists chunks_embedding_idx on chunks using hnsw (embedding vector_cosine_ops);

-- Similarity search function
create or replace function match_chunks (
  query_embedding vector(1536),
  match_threshold float default 0.3,
  match_count int default 5
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    c.id,
    c.document_id,
    c.content,
    c.metadata,
    1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  where 1 - (c.embedding <=> query_embedding) > match_threshold
  order by c.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Optional RLS (open for demo; tighten for multi-user)
alter table documents enable row level security;
alter table chunks enable row level security;

create policy "Allow all on documents" on documents for all using (true) with check (true);
create policy "Allow all on chunks" on chunks for all using (true) with check (true);
