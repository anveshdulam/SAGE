-- 1. Drop the old chunks table since we need a new vector dimension size
DROP TABLE IF EXISTS chunks CASCADE;

-- 2. Recreate the chunks table with VECTOR(768) for Gemini
CREATE TABLE chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES sources(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  page_number INTEGER,
  embedding VECTOR(768),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Create the index for fast similarity search
CREATE INDEX ON chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;

-- 4. Create the match_chunks Postgres function for our backend to call
CREATE OR REPLACE FUNCTION match_chunks (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  p_notebook_id uuid
)
RETURNS TABLE (
  id uuid,
  content text,
  page_number int,
  filename text,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    chunks.id,
    chunks.content,
    chunks.page_number,
    sources.filename,
    1 - (chunks.embedding <=> query_embedding) AS similarity
  FROM chunks
  JOIN sources ON chunks.source_id = sources.id
  WHERE sources.notebook_id = p_notebook_id
    AND 1 - (chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY chunks.embedding <=> query_embedding
  LIMIT match_count;
$$;
