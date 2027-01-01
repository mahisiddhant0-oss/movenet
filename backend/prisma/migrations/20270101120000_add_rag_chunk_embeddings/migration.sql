-- RAG embeddings are stored separately from business records.
-- The vector is kept as PostgreSQL's native double precision[] so this migration
-- works with the existing PostGIS image without requiring a new database extension.
CREATE TABLE "rag_chunk_embeddings" (
  "chunk_id" VARCHAR(255) PRIMARY KEY,
  "source_id" VARCHAR(120) NOT NULL,
  "source_version" INTEGER NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "section_path" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "audience" VARCHAR(16) NOT NULL,
  "content_type" VARCHAR(32) NOT NULL,
  "source_status" VARCHAR(16) NOT NULL,
  "content" TEXT NOT NULL,
  "ordinal" INTEGER NOT NULL,
  "embedding" DOUBLE PRECISION[] NOT NULL,
  "dimensions" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "rag_chunk_embeddings_source_version_key"
    UNIQUE ("source_id", "source_version", "ordinal"),
  CONSTRAINT "rag_chunk_embeddings_version_check"
    CHECK ("source_version" > 0),
  CONSTRAINT "rag_chunk_embeddings_ordinal_check"
    CHECK ("ordinal" >= 0),
  CONSTRAINT "rag_chunk_embeddings_dimensions_check"
    CHECK ("dimensions" > 0)
);

CREATE INDEX "rag_chunk_embeddings_source_idx"
  ON "rag_chunk_embeddings" ("source_id", "source_version");

CREATE INDEX "rag_chunk_embeddings_audience_status_idx"
  ON "rag_chunk_embeddings" ("audience", "source_status");
