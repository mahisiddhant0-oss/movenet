import { postgresPool } from "../../../integrations/postgres/client.js";
import type { Pool } from "pg";

import type {
  RagVectorRecord,
  RagVectorStore
} from "./rag.vector-store.types.js";
import type { RagAudience } from "./rag.types.js";

type QueryablePool = Pick<Pool, "query">;

type RagVectorRecordRow = {
  chunk_id: string;
  source_id: string;
  source_version: number;
  title: string;
  section_path: string[];
  audience: RagVectorRecord["audience"];
  content_type: RagVectorRecord["contentType"];
  source_status: RagVectorRecord["sourceStatus"];
  content: string;
  ordinal: number;
  embedding: number[];
};

const validateRecord = (record: RagVectorRecord): void => {
  if (!record.chunkId.trim()) {
    throw new Error("RAG vector record chunkId cannot be empty.");
  }

  if (!record.sourceId.trim()) {
    throw new Error("RAG vector record sourceId cannot be empty.");
  }

  if (record.embedding.length === 0) {
    throw new Error(
      `RAG vector record "${record.chunkId}" has an empty embedding.`
    );
  }

  if (
    record.embedding.some((value) => !Number.isFinite(value))
  ) {
    throw new Error(
      `RAG vector record "${record.chunkId}" has an invalid embedding.`
    );
  }
};

export class PostgresRagVectorStore implements RagVectorStore {
  private readonly pool: QueryablePool;

  constructor(pool: QueryablePool = postgresPool) {
    this.pool = pool;
  }

  async upsert(
    records: readonly RagVectorRecord[]
  ): Promise<void> {
    for (const record of records) {
      validateRecord(record);

      await this.pool.query(
        `
          INSERT INTO "rag_chunk_embeddings" (
            "chunk_id",
            "source_id",
            "source_version",
            "title",
            "section_path",
            "audience",
            "content_type",
            "source_status",
            "content",
            "ordinal",
            "embedding",
            "dimensions"
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT ("chunk_id") DO UPDATE SET
            "source_id" = EXCLUDED."source_id",
            "source_version" = EXCLUDED."source_version",
            "title" = EXCLUDED."title",
            "section_path" = EXCLUDED."section_path",
            "audience" = EXCLUDED."audience",
            "content_type" = EXCLUDED."content_type",
            "source_status" = EXCLUDED."source_status",
            "content" = EXCLUDED."content",
            "ordinal" = EXCLUDED."ordinal",
            "embedding" = EXCLUDED."embedding",
            "dimensions" = EXCLUDED."dimensions",
            "updated_at" = NOW()
        `,
        [
          record.chunkId,
          record.sourceId,
          record.sourceVersion,
          record.title,
          [...record.sectionPath],
          record.audience,
          record.contentType,
          record.sourceStatus,
          record.content,
          record.ordinal,
          [...record.embedding],
          record.embedding.length
        ]
      );
    }
  }

  async deleteSourceVersion(
    sourceId: string,
    sourceVersion: number
  ): Promise<void> {
    await this.pool.query(
      `
        DELETE FROM "rag_chunk_embeddings"
        WHERE "source_id" = $1
          AND "source_version" = $2
      `,
      [sourceId, sourceVersion]
    );
  }

  async findActiveCandidates(
    audience: RagAudience
  ): Promise<readonly RagVectorRecord[]> {
    const result = await this.pool.query<RagVectorRecordRow>(
      `
        SELECT
          "chunk_id",
          "source_id",
          "source_version",
          "title",
          "section_path",
          "audience",
          "content_type",
          "source_status",
          "content",
          "ordinal",
          "embedding"
        FROM "rag_chunk_embeddings"
        WHERE "source_status" = 'ACTIVE'
          AND "audience" IN ($1, 'ALL')
        ORDER BY "source_id" ASC, "ordinal" ASC
      `,
      [audience]
    );

    return result.rows.map((row) => ({
      chunkId: row.chunk_id,
      sourceId: row.source_id,
      sourceVersion: row.source_version,
      title: row.title,
      sectionPath: row.section_path,
      audience: row.audience,
      contentType: row.content_type,
      sourceStatus: row.source_status,
      content: row.content,
      ordinal: row.ordinal,
      embedding: row.embedding
    }));
  }

  async count(): Promise<number> {
    const result = await this.pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS "count" FROM "rag_chunk_embeddings"`
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error("RAG vector count query returned no result.");
    }

    return Number(row.count);
  }
}

export const ragVectorStore = new PostgresRagVectorStore();
